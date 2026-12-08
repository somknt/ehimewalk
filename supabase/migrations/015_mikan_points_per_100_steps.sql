-- =============================================================================
-- EhimeWalk：015 みかんポイントの新しい規則（2026-12-08 決定）。014 のあとに実行する
-- 何回実行してもよい。データは消さない
--
-- 1. みかんポイントは 100 歩 = 1（前は 10 歩 = 1）。端数は切り捨て。1 日の上限なし
-- 2. 限定アイテムの交換に使うポイントも 10 分の 1：N 20・R 30・SR 60・SSR 100（必要な歩数は前と同じ）
-- 3. いま持っているみかんポイントと、付与済みの数を、新しい規則の数にする（10 で割る。はじめて実行したときだけ）
--    例：3,061 ポイント → 306。3,192 歩で 319 付与済みの日 → 31（この日は 3,200 歩になると 1 増える）
--    減らした分は台帳（mikan_point_transactions）に admin_adjustment として残す
-- 4. 数える歩数（記録とポイント）は、次の両方を満たす日だけ
--    - 登録した日（profiles.created_at の日本時間の日付）から後
--    - その日か前の日に、アプリを開いている（activity_days。アプリを開くと歩数の同期で今日が記録される）
--      アプリを開くと、その日と次の日の歩数を数える。2 日続けて開かなかった日の歩数は数えない
--      （歩数は日ごとの合計で届くので、時刻ではなく日付で決める。開いてから少なくとも 24 時間は数える）
--    - デモ用アカウントは、発表のため、この 2 つの条件を付けない
-- - 値を変えるときは frontend/src/domain/points.ts と mikanPoints.ts も直す
-- - 015 のあとに 012 を実行し直すと止まる（10 歩 = 1 に戻るため。012 の先頭で止める）
-- =============================================================================

-- ---- 3. いままでの数を、新しい規則の数にする（はじめて実行したときだけ） ----
do $$
declare
  v_has_rate boolean := exists (select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid = p.pronamespace
                                 where n.nspname = 'private' and p.proname = 'steps_per_mikan_point');
  v_has_rescale boolean := exists (select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid = p.pronamespace
                                    where n.nspname = 'private' and p.proname = 'mikan_points_rescaled_015');
begin
  -- 付与済みの数（前の版の 015 を実行済みなら、もう直してある）
  if not v_has_rate then
    update public.step_records set awarded_mikan_points = awarded_mikan_points / 10 where awarded_mikan_points > 0;
  end if;
  -- 持っているみかんポイント
  if not v_has_rescale then
    insert into public.mikan_point_transactions (user_id, amount, reason, ref_key)
    select user_id, (mikan_points / 10) - mikan_points, 'admin_adjustment', '015_per_100_steps'
      from public.coin_balances where mikan_points >= 1 and mikan_points <> mikan_points / 10;
    update public.coin_balances set mikan_points = mikan_points / 10, updated_at = pg_catalog.now() where mikan_points > 0;
  end if;
end;
$$;

-- 3 を実行済みの印（中身は使わない）
create or replace function private.mikan_points_rescaled_015()
returns boolean language sql immutable set search_path = '' as $$ select true; $$;

-- ---- 1. 何歩で 1 みかんポイントか ----
create or replace function private.steps_per_mikan_point()
returns integer language sql immutable set search_path = '' as $$
  select 100;
$$;

-- その日の歩数から、付与済みとの差分だけみかんポイントを付与する（012 の関数を置き換える。名前は同じ）
create or replace function private.award_step_coins(p_user_id uuid, p_date date)
returns integer language plpgsql volatile set search_path = '' as $$
declare
  v_today date := private.jst_today();
  v_steps integer;
  v_awarded integer;
  v_add integer;
begin
  if p_date < v_today - 6 or p_date > v_today then
    return 0;
  end if;
  select steps, awarded_mikan_points into v_steps, v_awarded
    from public.step_records where user_id = p_user_id and step_date = p_date for update;
  if not found then
    return 0;
  end if;
  v_add := greatest(0, (v_steps / private.steps_per_mikan_point()) - v_awarded);
  if v_add > 0 then
    update public.step_records set awarded_mikan_points = awarded_mikan_points + v_add where user_id = p_user_id and step_date = p_date;
    perform private.add_mikan_points(p_user_id, v_add, 'step_reward', private.date_key(p_date));
  end if;
  return v_add;
end;
$$;

-- ---- 2. 交換に使うみかんポイント（012 の 10 分の 1） ----
create or replace function private.exchange_price(p_rarity public.rarity)
returns integer language sql immutable set search_path = '' as $$
  select case p_rarity when 'SSR' then 100 when 'SR' then 60 when 'R' then 30 else 20 end;
$$;

-- ---- 4. その日の歩数を数えるか ----
create or replace function private.step_day_counts(p_uid uuid, p_date date)
returns boolean language sql stable set search_path = '' as $$
  select private.is_demo(p_uid)
      or (p_date >= coalesce((select (created_at at time zone 'Asia/Tokyo')::date from public.profiles where user_id = p_uid), p_date)
          and exists (select 1 from public.activity_days a
                       where a.user_id = p_uid and a.active_date in (p_date, p_date - 1)));
$$;

-- 歩数の同期の本体（014 の内容に、4 の条件を足した。数えなかった日の数を skippedDays で返す）
create or replace function private.sync_steps_core(p_uid uuid, p_source public.step_source, p_days jsonb)
returns jsonb language plpgsql volatile set search_path = '' as $$
declare
  v_today date := private.jst_today();
  v_from date := least(private.jst_today() - 6, pg_catalog.date_trunc('month', private.jst_today()::timestamp)::date);
  v_day jsonb;
  v_date date;
  v_steps numeric;
  v_synced integer := 0;
  v_skipped integer := 0;
  v_awarded integer := 0;
begin
  if p_source is null then perform private.fail('invalid_input', '歩数の取得元が正しくありません。'); end if;
  if p_days is null or jsonb_typeof(p_days) <> 'array' or jsonb_array_length(p_days) > 62 then
    perform private.fail('invalid_input', '歩数のデータが正しくありません。');
  end if;

  perform private.lock_user(p_uid);
  -- アプリを開いた日として、先に今日を記録する（今日の歩数を数えるため）
  insert into public.activity_days (user_id, active_date) values (p_uid, v_today) on conflict do nothing;
  for v_day in select value from jsonb_array_elements(p_days) loop
    -- クライアントからの値は信用しない。形が正しく、範囲内のものだけ受け付ける
    continue when jsonb_typeof(v_day) <> 'object'
               or coalesce(v_day ->> 'date', '') !~ '^\d{4}-\d{2}-\d{2}$'
               or jsonb_typeof(v_day -> 'steps') is distinct from 'number';
    begin
      v_date := (v_day ->> 'date')::date;
    exception when others then
      continue;
    end;
    v_steps := (v_day ->> 'steps')::numeric;
    continue when v_date > v_today or v_date < v_from or v_steps <> trunc(v_steps) or v_steps < 0 or v_steps > 100000;
    -- 登録する前の日・アプリを 2 日続けて開かなかった日は数えない（歩数が 0 の日は数えない）
    if not private.step_day_counts(p_uid, v_date) then
      if v_steps > 0 then v_skipped := v_skipped + 1; end if;
      continue;
    end if;

    insert into public.step_records (user_id, step_date, raw_steps, source, verification, synced_at)
    values (p_uid, v_date, v_steps::integer, p_source,
            case when p_source = 'demo' then 'excluded'::public.step_verification else 'pending'::public.step_verification end,
            pg_catalog.now())
    on conflict (user_id, step_date) do update
       set raw_steps = greatest(public.step_records.raw_steps, excluded.raw_steps),
           source = case when excluded.raw_steps >= public.step_records.raw_steps then excluded.source
                         else public.step_records.source end,
           synced_at = excluded.synced_at,
           -- 信頼済み（trusted）はこの関数では付けない。デモの歩数を含む日は対象外（excluded）
           verification = case when excluded.source = 'demo' or public.step_records.source = 'demo'
                                    or public.step_records.demo_added_steps > 0
                               then 'excluded'::public.step_verification else 'pending'::public.step_verification end;
    v_synced := v_synced + 1;
    v_awarded := v_awarded + private.award_step_coins(p_uid, v_date);
  end loop;

  return jsonb_build_object('source', p_source, 'syncedDays', v_synced, 'skippedDays', v_skipped, 'awardedPoints', v_awarded,
                            'syncedAt', private.iso(pg_catalog.now()), 'balance', private.balance_json(p_uid));
end;
$$;

-- ショートカットから歩数を受け取る（014 の内容に、数えなかった日の知らせを足した）
create or replace function public.import_steps_with_token(p_token text, p_steps text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  t public.step_import_tokens;
  v_days jsonb;
  v_result jsonb;
  v_today_steps integer;
  v_skipped integer;
  v_message text;
begin
  if p_token is null or pg_catalog.btrim(p_token) !~ '^[0-9a-f]{64}$' then
    return jsonb_build_object('ok', false, 'reason', 'invalid_token',
      'message', 'EhimeWalk のアプリの「iPhoneの歩数を取り込む」ボタンから実行してください。');
  end if;
  select * into t from public.step_import_tokens where token_hash = private.sha256_hex(pg_catalog.btrim(p_token)) for update;
  if not found or t.used_at is not null then
    return jsonb_build_object('ok', false, 'reason', 'invalid_token',
      'message', 'この取り込みは使用済みです。EhimeWalk のアプリから、もう一度ボタンを押してください。');
  end if;
  if t.expires_at < pg_catalog.now() then
    return jsonb_build_object('ok', false, 'reason', 'expired',
      'message', '時間がたったため取り込めませんでした。EhimeWalk のアプリから、もう一度ボタンを押してください。');
  end if;

  v_days := private.parse_step_lines(p_steps);
  if jsonb_array_length(v_days) = 0 then
    -- 合言葉は使わずに残す（設定を直して 10 分以内なら、もう一度実行できる）
    return jsonb_build_object('ok', false, 'reason', 'no_steps',
      'message', '歩数を読み取れませんでした。ヘルスケアの「歩数」の読み取りを許可しているか確かめてください。');
  end if;

  v_result := private.sync_steps_core(t.user_id, 'healthkit', v_days);
  v_skipped := (v_result ->> 'skippedDays')::integer;
  select steps into v_today_steps from public.step_records where user_id = t.user_id and step_date = private.jst_today();
  update public.step_import_tokens
     set used_at = pg_catalog.now(), imported_days = (v_result ->> 'syncedDays')::integer, imported_today_steps = coalesce(v_today_steps, 0)
   where token_hash = t.token_hash;
  v_message := pg_catalog.format('今日の歩数 %s 歩を取り込みました（みかんポイント +%s）',
                                 pg_catalog.btrim(pg_catalog.to_char(coalesce(v_today_steps, 0), 'FM999,999')),
                                 pg_catalog.btrim(pg_catalog.to_char((v_result ->> 'awardedPoints')::integer, 'FM999,999,999')));
  if v_skipped > 0 then
    v_message := v_message || pg_catalog.format('。アプリを開いていなかった日など %s 日分は数えていません', v_skipped);
  end if;
  return jsonb_build_object(
    'ok', true,
    'syncedDays', (v_result ->> 'syncedDays')::integer,
    'skippedDays', v_skipped,
    'awardedPoints', (v_result ->> 'awardedPoints')::integer,
    'todaySteps', coalesce(v_today_steps, 0),
    'message', v_message);
end;
$$;

-- 限定アイテムの交換（012 の内容から、足りないときの「約 ○ 歩」だけを新しい規則にした）
create or replace function public.exchange_spot_item(p_spot_id text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_uid();
  s public.spots;
  v_rarity public.rarity;
  v_price integer;
  v_points integer;
begin
  select * into s from public.spots where spot_id = p_spot_id;
  if not found or s.tier = 'small' or s.reward_item_id is null then
    perform private.fail('not_found', 'このスポットには、交換できる限定アイテムがありません。');
  end if;
  select rarity into v_rarity from public.items where item_id = s.reward_item_id;
  v_price := private.exchange_price(v_rarity);

  perform private.lock_user(v_uid);
  if exists (select 1 from public.inventory where user_id = v_uid and item_id = s.reward_item_id) then
    return jsonb_build_object('itemId', s.reward_item_id, 'exchanged', false, 'alreadyOwned', true, 'cost', 0,
                              'balance', private.balance_json(v_uid));
  end if;
  if not exists (select 1 from public.visits where user_id = v_uid and spot_id = s.spot_id) then
    perform private.fail('invalid_input', '先にこのスポットを訪れてチェックインすると、交換できるようになります。');
  end if;
  select mikan_points into v_points from public.coin_balances where user_id = v_uid;
  if v_points < v_price then
    perform private.fail('insufficient_points',
      'みかんポイントが足りません。あと ' || (v_price - v_points) || ' ポイント（約 '
      || ((v_price - v_points) * private.steps_per_mikan_point()) || ' 歩）で交換できます。');
  end if;
  perform private.add_mikan_points(v_uid, -v_price, 'item_exchange', s.reward_item_id);
  insert into public.inventory (user_id, item_id, acquired_via) values (v_uid, s.reward_item_id, 'spot')
  on conflict (user_id, item_id) do nothing;
  return jsonb_build_object('itemId', s.reward_item_id, 'exchanged', true, 'alreadyOwned', false, 'cost', v_price,
                            'balance', private.balance_json(v_uid));
end;
$$;

-- データの削除（014 と同じ。002〜006 などを実行し直したあとに 015 を実行し直すと、この形に戻る）
create or replace function private.reset_user_data(p_user_id uuid)
returns void language plpgsql volatile set search_path = '' as $$
begin
  delete from public.step_import_tokens where user_id = p_user_id;
  delete from public.character_equipment where user_id = p_user_id;
  delete from public.inventory where user_id = p_user_id;
  delete from public.coin_transactions where user_id = p_user_id;
  delete from public.mikan_point_transactions where user_id = p_user_id;
  delete from public.step_records where user_id = p_user_id;
  delete from public.gacha_draws where user_id = p_user_id;
  delete from public.visits where user_id = p_user_id;
  delete from public.spot_rewards where user_id = p_user_id;
  delete from public.friendships where p_user_id in (user_low, user_high);
  delete from public.cheers where from_user = p_user_id or to_user = p_user_id;
  delete from public.quest_claims where user_id = p_user_id;
  delete from public.ai_quests where user_id = p_user_id;
  delete from public.activity_days where user_id = p_user_id;
  delete from public.demo_history where user_id = p_user_id;
  delete from public.characters where user_id = p_user_id;
  update public.coin_balances set balance = 0, mikan_points = 0, updated_at = pg_catalog.now() where user_id = p_user_id;
  -- フレンドID（friend_code）は変えない
  update public.profiles
     set username = 'ぼうけんしゃ', selected_region = '38', ehime_ranking_opt_in = true, title_id = 'mikan_novice',
         daily_goal = 6000, onboarded = false, reduce_gacha_effects = false, updated_at = pg_catalog.now()
   where user_id = p_user_id;
  perform private.init_user_data(p_user_id);
end;
$$;

-- ---- 権限 ----
revoke all on function public.exchange_spot_item(text) from public, anon, authenticated;
grant execute on function public.exchange_spot_item(text) to authenticated;
revoke all on function public.import_steps_with_token(text, text) from public;
grant execute on function public.import_steps_with_token(text, text) to anon, authenticated;
revoke all on function private.steps_per_mikan_point() from public, anon, authenticated;
revoke all on function private.mikan_points_rescaled_015() from public, anon, authenticated;
revoke all on function private.award_step_coins(uuid, date) from public, anon, authenticated;
revoke all on function private.exchange_price(public.rarity) from public, anon, authenticated;
revoke all on function private.step_day_counts(uuid, date) from public, anon, authenticated;
revoke all on function private.sync_steps_core(uuid, public.step_source, jsonb) from public, anon, authenticated;
