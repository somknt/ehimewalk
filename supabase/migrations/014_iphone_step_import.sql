-- =============================================================================
-- EhimeWalk：014 iPhone のヘルスケアの歩数を、ショートカットで取り込む（2026-12-08）。013 のあとに実行する
-- 何回実行してもよい。データは消さない
--
-- 流れ（説明は docs/iphone-shortcut.md）
-- 1. アプリが public.create_step_import_token() で、10 分だけ使える 1 回限りの合言葉を作る（ログイン中の本人）
-- 2. アプリが iPhone の「ショートカット」を開き、合言葉を渡す
-- 3. ショートカットがヘルスケアの日ごとの歩数を読み、public.import_steps_with_token(合言葉, 歩数の文字) を呼ぶ
--    （ショートカットはログインしていないので anon で呼ぶ。合言葉で本人を確かめる）
-- 4. 歩数は sync_steps と同じ規則で記録する（取得元 healthkit。同じ日は大きいほうを残す。ポイントは直近 7 日分）
--
-- - 合言葉はデータベースに SHA-256 のハッシュだけを保存する（元の値は保存しない）
-- - 回数の制限はない（合言葉を作るのは 10 分に 20 回まで。連打やいたずらを防ぐため）
-- - 012 を実行し直したら、この 014 も実行し直す（データの削除で合言葉の記録も消すため。012 の reset_user_data を置き換える）
-- - 015 を実行したあとは、実行し直さない（歩数を数える条件が外れるため、下で止める）
-- =============================================================================
-- 015 を実行済みなら、ここで止める（このあとの文は実行されない）
do $$
begin
  if exists (select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid = p.pronamespace
              where n.nspname = 'private' and p.proname = 'mikan_points_rescaled_015') then
    raise exception '014 は、015 を実行したあとは実行し直せません'
      using hint = '歩数を数える条件（登録した日から・アプリを開いた日とその次の日だけ）が外れるためです。関数を作り直したいときは、015 を実行し直してください。';
  end if;
end;
$$;

-- ---- 合言葉 ----
create table if not exists public.step_import_tokens (
  token_hash text primary key check (token_hash ~ '^[0-9a-f]{64}$'),
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  -- 使ったとき（1 回だけ使える）と、そのときの結果（アプリの「最後に取り込んだ時刻」の表示に使う）
  used_at timestamptz,
  imported_days integer,
  imported_today_steps integer
);
create index if not exists step_import_tokens_user_idx on public.step_import_tokens (user_id, created_at desc);
alter table public.step_import_tokens enable row level security;
-- 直接は読み書きさせない（下の関数だけが使う）
revoke all on table public.step_import_tokens from public, anon, authenticated;

create or replace function private.sha256_hex(p_text text)
returns text language sql immutable set search_path = '' as $$
  select pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(p_text, 'UTF8')), 'hex');
$$;

-- ---- 歩数の同期の本体（001 の sync_steps の中身。本人の確認だけを外に出した） ----
-- 001 からの変更：同じ日の歩数が小さい値で送られてきたときは、取得元（source）を書き換えない
--（ヘルスケアで取り込んだ 8,000 歩の日に、アプリで数えた 500 歩を送っても「healthkit」のまま）
create or replace function private.sync_steps_core(p_uid uuid, p_source public.step_source, p_days jsonb)
returns jsonb language plpgsql volatile set search_path = '' as $$
declare
  v_today date := private.jst_today();
  v_from date := least(private.jst_today() - 6, pg_catalog.date_trunc('month', private.jst_today()::timestamp)::date);
  v_day jsonb;
  v_date date;
  v_steps numeric;
  v_synced integer := 0;
  v_awarded integer := 0;
begin
  if p_source is null then perform private.fail('invalid_input', '歩数の取得元が正しくありません。'); end if;
  if p_days is null or jsonb_typeof(p_days) <> 'array' or jsonb_array_length(p_days) > 62 then
    perform private.fail('invalid_input', '歩数のデータが正しくありません。');
  end if;

  perform private.lock_user(p_uid);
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

  insert into public.activity_days (user_id, active_date) values (p_uid, v_today) on conflict do nothing;
  return jsonb_build_object('source', p_source, 'syncedDays', v_synced, 'awardedPoints', v_awarded,
                            'syncedAt', private.iso(pg_catalog.now()), 'balance', private.balance_json(p_uid));
end;
$$;

-- 001 の sync_steps を、本体を呼ぶ形に置き換える（引数・戻り値・権限は同じ）
create or replace function public.sync_steps(p_source text, p_days jsonb)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_uid();
  v_source public.step_source;
begin
  begin
    v_source := p_source::public.step_source;
  exception when others then
    perform private.fail('invalid_input', '歩数の取得元が正しくありません。');
  end;
  return private.sync_steps_core(v_uid, v_source, p_days);
end;
$$;

-- ---- 1. 合言葉を作る（ログイン中の本人） ----
create or replace function public.create_step_import_token()
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_uid();
  v_token text;
  v_expires timestamptz := pg_catalog.now() + interval '10 minutes';
begin
  perform private.lock_user(v_uid);
  if (select count(*) from public.step_import_tokens
       where user_id = v_uid and created_at > pg_catalog.now() - interval '10 minutes') >= 20 then
    perform private.fail('invalid_input', '取り込みのボタンが続けて押されました。少し待ってから、もう一度お試しください。');
  end if;
  -- 古い合言葉は消す（最後に使ったものは「最後に取り込んだ時刻」のために残す）
  delete from public.step_import_tokens t
   where t.user_id = v_uid and t.created_at < pg_catalog.now() - interval '1 day'
     and t.token_hash is distinct from (select l.token_hash from public.step_import_tokens l
                                         where l.user_id = v_uid and l.used_at is not null
                                         order by l.used_at desc limit 1);
  -- 乱数 244 ビット（gen_random_uuid 2 つ分）
  v_token := pg_catalog.replace(gen_random_uuid()::text, '-', '') || pg_catalog.replace(gen_random_uuid()::text, '-', '');
  insert into public.step_import_tokens (token_hash, user_id, expires_at) values (private.sha256_hex(v_token), v_uid, v_expires);
  return jsonb_build_object('token', v_token, 'expiresAt', private.iso(v_expires));
end;
$$;

-- 歩数の文字を、sync_steps の形（[{date, steps}]）にする。
-- 1 行に 1 日：「2026-12-07,8123」「2026/12/07 8,123」「2026-12-07, 8123.0」などを受け付ける。読めない行は飛ばす。
-- 同じ日が何度もあれば大きいほうを使う（足し算はしない。iPhone と Apple Watch の二重計上を防ぐ）
create or replace function private.parse_step_lines(p_text text)
returns jsonb language plpgsql immutable set search_path = '' as $$
declare
  v_line text;
  v_m text[];
  v_num text;
  v_date date;
  v_steps integer;
  v_map jsonb := '{}'::jsonb;
begin
  if p_text is null then return '[]'::jsonb; end if;
  foreach v_line in array pg_catalog.regexp_split_to_array(pg_catalog.left(p_text, 20000), E'[\\r\\n;]+') loop
    v_m := pg_catalog.regexp_match(v_line, '(\d{4})\s*[-/.年]\s*(\d{1,2})\s*[-/.月]\s*(\d{1,2})\s*日?[^0-9]+([0-9][0-9,. ]*)');
    continue when v_m is null;
    v_num := pg_catalog.replace(pg_catalog.replace(v_m[4], ',', ''), ' ', '');
    continue when v_num !~ '^\d{1,7}(\.\d+)?$';
    begin
      v_date := pg_catalog.make_date(v_m[1]::integer, v_m[2]::integer, v_m[3]::integer);
    exception when others then
      continue;
    end;
    v_steps := pg_catalog.round(v_num::numeric)::integer;
    continue when v_steps > 100000;
    if coalesce((v_map ->> private.date_key(v_date))::integer, -1) < v_steps then
      v_map := v_map || jsonb_build_object(private.date_key(v_date), v_steps);
    end if;
  end loop;
  return coalesce((select jsonb_agg(jsonb_build_object('date', key, 'steps', value::integer) order by key)
                     from jsonb_each_text(v_map)), '[]'::jsonb);
end;
$$;

-- ---- 2. ショートカットから歩数を受け取る（anon で呼ばれる。合言葉で本人を確かめる） ----
-- 戻り値は、成功・失敗ともに { ok, message, ... }（ショートカットが message を通知に出す）
create or replace function public.import_steps_with_token(p_token text, p_steps text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  t public.step_import_tokens;
  v_days jsonb;
  v_result jsonb;
  v_today_steps integer;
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
  select steps into v_today_steps from public.step_records where user_id = t.user_id and step_date = private.jst_today();
  update public.step_import_tokens
     set used_at = pg_catalog.now(), imported_days = (v_result ->> 'syncedDays')::integer, imported_today_steps = coalesce(v_today_steps, 0)
   where token_hash = t.token_hash;
  return jsonb_build_object(
    'ok', true,
    'syncedDays', (v_result ->> 'syncedDays')::integer,
    'awardedPoints', (v_result ->> 'awardedPoints')::integer,
    'todaySteps', coalesce(v_today_steps, 0),
    'message', pg_catalog.format('今日の歩数 %s 歩を取り込みました（みかんポイント +%s）',
                                 pg_catalog.btrim(pg_catalog.to_char(coalesce(v_today_steps, 0), 'FM999,999')),
                                 pg_catalog.btrim(pg_catalog.to_char((v_result ->> 'awardedPoints')::integer, 'FM999,999,999'))));
end;
$$;

-- ---- 3. 最後に取り込んだ時刻（アプリの表示用） ----
create or replace function public.get_step_import_status()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_uid();
  t public.step_import_tokens;
begin
  select * into t from public.step_import_tokens where user_id = v_uid and used_at is not null order by used_at desc limit 1;
  if not found then
    return jsonb_build_object('lastImportedAt', null, 'lastImportedDays', null, 'lastTodaySteps', null);
  end if;
  return jsonb_build_object('lastImportedAt', private.iso(t.used_at), 'lastImportedDays', t.imported_days,
                            'lastTodaySteps', t.imported_today_steps);
end;
$$;

-- ---- データの削除で、合言葉の記録も消す（012 の内容に 1 行足す） ----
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
revoke all on function private.sync_steps_core(uuid, public.step_source, jsonb) from public, anon, authenticated;
revoke all on function private.parse_step_lines(text) from public, anon, authenticated;
revoke all on function private.sha256_hex(text) from public, anon, authenticated;
revoke all on function public.sync_steps(text, jsonb) from public, anon;
grant execute on function public.sync_steps(text, jsonb) to authenticated;
revoke all on function public.create_step_import_token() from public, anon, authenticated;
grant execute on function public.create_step_import_token() to authenticated;
revoke all on function public.get_step_import_status() from public, anon, authenticated;
grant execute on function public.get_step_import_status() to authenticated;
-- ショートカットはログインしていないので anon にも許す（合言葉が無ければ何もできない）
revoke all on function public.import_steps_with_token(text, text) from public;
grant execute on function public.import_steps_with_token(text, text) to anon, authenticated;
