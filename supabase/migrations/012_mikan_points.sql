-- =============================================================================
-- EhimeWalk：012 みかんポイント（2026-12-04 決定）。011 のあとに実行する。2 回実行しても壊れない。データは消さない
--
-- - 歩数でもらえるのは、コインではなく「みかんポイント」にする（10 歩 = 1 ポイント。1 日の上限なし。直近 7 日分）
--   - 012 を実行するまでの歩数は、コインでもらい済みなので、みかんポイントは付けない（さかのぼって付けない）
--   - これまでにもらったコインは、そのまま残る
-- - 中・大スポットの限定アイテムは、はじめて訪れても無料ではもらえない。訪れたスポットの限定アイテムを、
--   みかんポイントで交換する（public.exchange_spot_item）。交換に使うポイント：R 300・SR 600・SSR 1,000（N 200）
--   - すでに持っている限定アイテムは、そのまま残る
-- - コインは、スポットの報酬・ログインボーナス・クエストの報酬でもらえる（ガチャに使う。いままでどおり）
-- - 値を変えるときは frontend/src/domain/mikanPoints.ts も直す
-- - 015（100 歩 = 1）を実行したあとは、実行し直さない（10 歩 = 1 に戻るため、下で止める）
-- =============================================================================
-- 015 を実行済みなら、ここで止める（このあとの文は実行されない）
do $$
begin
  if exists (select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid = p.pronamespace
              where n.nspname = 'private' and p.proname = 'steps_per_mikan_point') then
    raise exception '012 は、015 を実行したあとは実行し直せません'
      using hint = 'みかんポイントが 10 歩 = 1 に戻るためです。関数を作り直したいときは、015 を実行し直してください。';
  end if;
end;
$$;

-- ---- 残高と台帳 ----

-- 残高は coin_balances の行に持つ（この行の FOR UPDATE をユーザーごとのロックとして使っているため）
alter table public.coin_balances add column if not exists mikan_points integer not null default 0;
alter table public.coin_balances drop constraint if exists coin_balances_mikan_points_check;
alter table public.coin_balances add constraint coin_balances_mikan_points_check check (mikan_points >= 0);

-- みかんポイントの取引履歴（台帳）
create table if not exists public.mikan_point_transactions (
  transaction_id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  amount integer not null check (amount <> 0),
  -- step_reward：歩数 / item_exchange：限定アイテムの交換 / demo_grant：デモ操作 / admin_adjustment：管理者の訂正
  reason text not null check (reason in ('step_reward', 'item_exchange', 'demo_grant', 'admin_adjustment')),
  -- 歩数：日付 / 交換：アイテム ID
  ref_key text,
  created_at timestamptz not null default now()
);
create index if not exists mikan_point_transactions_user_idx on public.mikan_point_transactions (user_id, created_at desc);
-- 同じアイテムは 1 回しか交換しない
create unique index if not exists mikan_point_transactions_exchange_once_idx
  on public.mikan_point_transactions (user_id, ref_key) where reason = 'item_exchange';

alter table public.mikan_point_transactions enable row level security;
drop policy if exists mikan_transactions_own on public.mikan_point_transactions;
create policy mikan_transactions_own on public.mikan_point_transactions for select to authenticated using (user_id = (select auth.uid()));
revoke all on table public.mikan_point_transactions from anon, authenticated;
grant select on table public.mikan_point_transactions to authenticated;

-- この日の歩数で付与済みのみかんポイント（二重付与の防止。差分だけを付与する）
do $$
begin
  if not exists (select 1 from information_schema.columns
                  where table_schema = 'public' and table_name = 'step_records' and column_name = 'awarded_mikan_points') then
    alter table public.step_records add column awarded_mikan_points integer not null default 0 check (awarded_mikan_points >= 0);
    -- いままでの歩数はコインでもらい済みなので、付与済みにしておく（さかのぼって付けない）
    update public.step_records set awarded_mikan_points = steps / 10;
  end if;
end;
$$;

-- ---- 関数 ----

-- みかんポイントを増減する（呼ぶ前に private.lock_user）。足りなければ止める
create or replace function private.add_mikan_points(p_user_id uuid, p_amount integer, p_reason text, p_ref_key text)
returns integer language plpgsql volatile set search_path = '' as $$
declare
  v_points integer;
begin
  if p_amount = 0 then
    select mikan_points into v_points from public.coin_balances where user_id = p_user_id;
    return v_points;
  end if;
  update public.coin_balances
     set mikan_points = mikan_points + p_amount, updated_at = pg_catalog.now()
   where user_id = p_user_id and mikan_points + p_amount >= 0
  returning mikan_points into v_points;
  if not found then
    perform private.fail('insufficient_points', 'みかんポイントが足りません。');
  end if;
  insert into public.mikan_point_transactions (user_id, amount, reason, ref_key) values (p_user_id, p_amount, p_reason, p_ref_key);
  return v_points;
end;
$$;

-- その日の歩数から、付与済みとの差分だけみかんポイントを付与する（10 歩 = 1 ポイント、上限なし、直近 7 日分だけ）。
-- 001 の関数を置き換える（名前は同じ。sync_steps・demo_add_steps・demo_prepare_showcase から呼ばれる）。歩数でコインは付けない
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
  v_add := greatest(0, (v_steps / 10) - v_awarded);
  if v_add > 0 then
    update public.step_records set awarded_mikan_points = awarded_mikan_points + v_add where user_id = p_user_id and step_date = p_date;
    perform private.add_mikan_points(p_user_id, v_add, 'step_reward', private.date_key(p_date));
  end if;
  return v_add;
end;
$$;

-- 限定アイテムの交換に使うみかんポイント（レア度ごと）
create or replace function private.exchange_price(p_rarity public.rarity)
returns integer language sql immutable set search_path = '' as $$
  select case p_rarity when 'SSR' then 1000 when 'SR' then 600 when 'R' then 300 else 200 end;
$$;

-- PointBalance（todayStepPoints は、今日の歩数でもらったみかんポイント）
create or replace function private.balance_json(p_user_id uuid)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'balance', coalesce((select balance from public.coin_balances where user_id = p_user_id), 0),
    'mikanPoints', coalesce((select mikan_points from public.coin_balances where user_id = p_user_id), 0),
    'todayStepPoints', coalesce((select awarded_mikan_points from public.step_records
                                  where user_id = p_user_id and step_date = private.jst_today()), 0),
    'loginBonusClaimedToday', exists (select 1 from public.coin_transactions
                                       where user_id = p_user_id and reason = 'login_bonus'
                                         and ref_key = private.date_key(private.jst_today())),
    'loginBonusAmount', 10
  );
$$;

-- 自分のデータをすべて消して初期状態に戻す（006 の内容に、みかんポイントを足す）
create or replace function private.reset_user_data(p_user_id uuid)
returns void language plpgsql volatile set search_path = '' as $$
begin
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

-- チェックインの本体（011 の内容から、限定アイテムの無料の付与だけを外した）。
-- 限定アイテムは、訪れたあとに public.exchange_spot_item でみかんポイントと交換する
create or replace function private.spot_check_in(
  p_uid uuid, s public.spots, p_latitude double precision, p_longitude double precision, p_accuracy_m double precision,
  p_via text, p_quest_id text, p_demo_location boolean
)
returns jsonb language plpgsql volatile set search_path = '' as $$
declare
  r public.spot_reward_rules;
  v_demo boolean := coalesce(p_demo_location, false);
  v_lat double precision;
  v_lng double precision;
  v_acc double precision;
  v_distance integer;
  v_allowed integer;
  v_today date := private.jst_today();
  v_interval text;
  v_next timestamptz;
  v_first_reward boolean;
  v_coins integer;
  v_key text;
  v_period text;
  v_visit public.visits;
  v_first_visit boolean := false;
  v_quest_id uuid;
  v_via public.visit_via := 'list';
  v_awarded integer := 0;
  v_claimed boolean := false;
  v_limit_reached boolean := false;
  v_count integer;
begin
  if not s.is_active then
    perform private.fail('not_found', 'このスポットは、いまはチェックインできません（閉館・休館など）。');
  end if;
  select * into r from public.spot_reward_rules where tier = s.tier;
  if not found then perform private.fail('server_error', '報酬の設定がありません。'); end if;

  if v_demo then
    perform private.require_demo(p_uid);
    v_lat := s.latitude; v_lng := s.longitude; v_acc := 10;
  else
    v_lat := p_latitude; v_lng := p_longitude; v_acc := p_accuracy_m;
  end if;
  if not private.valid_lat_lng(v_lat, v_lng) then
    perform private.fail('invalid_input', '位置情報が正しくありません。');
  end if;
  if v_acc is null or v_acc = 'NaN'::float8 or v_acc < 0 or v_acc > r.max_accuracy_m then
    return jsonb_build_object('status', 'low_accuracy',
                              'accuracyM', case when v_acc is null or v_acc = 'NaN'::float8 or v_acc = 'Infinity'::float8 then null
                                                else round(v_acc::numeric) end);
  end if;
  v_distance := private.distance_m(s.latitude, s.longitude, v_lat, v_lng);
  v_allowed := coalesce(s.checkin_radius_m, r.default_radius_m) + least(v_acc, r.accuracy_allowance_m)::integer;
  if v_distance > v_allowed then
    return jsonb_build_object('status', 'too_far', 'distanceM', v_distance, 'allowedM', v_allowed);
  end if;

  -- ここから先は、同じユーザーの処理を 1 つずつ行う（連打・再送・複数端末の同時実行）
  perform private.lock_user(p_uid);
  v_interval := coalesce(s.reward_interval, r.reward_interval);

  -- 初回の訪問の記録（中・大だけ）。限定アイテムは付けない（みかんポイントで交換する）
  if s.tier <> 'small' then
    select * into v_visit from public.visits where user_id = p_uid and spot_id = s.spot_id;
    if not found then
      if p_via = 'ai_quest' and p_quest_id ~ '^[0-9a-fA-F-]{36}$' then
        select quest_id into v_quest_id from public.ai_quests
         where quest_id = p_quest_id::uuid and user_id = p_uid and s.spot_id = any (spot_ids);
        if v_quest_id is not null then v_via := 'ai_quest'; end if;
      end if;
      insert into public.visits (user_id, spot_id, via, quest_id, verified)
      values (p_uid, s.spot_id, v_via, v_quest_id, not v_demo)
      returning * into v_visit;
      v_first_visit := true;
    end if;
  end if;

  -- コイン：初回（小：はじめての受け取り / 中・大：はじめての訪問）か、再獲得（時間と期間の条件を満たすとき）
  v_next := private.spot_next_claim_at(p_uid, s, r, v_today);
  v_first_reward := case when s.tier = 'small' then v_next is null else v_first_visit end;
  if not v_first_reward and v_next is not null and v_next > pg_catalog.now() then
    v_claimed := true;
  end if;
  v_count := private.small_claims_today(p_uid, v_today);
  if not v_claimed and s.tier = 'small' and r.daily_claim_limit is not null and v_count >= r.daily_claim_limit then
    v_limit_reached := true;
  end if;
  if not v_claimed and not v_limit_reached then
    v_coins := case when v_first_reward then coalesce(s.first_coin_reward, r.first_coin_reward) else coalesce(s.coin_reward, r.coin_reward) end;
    v_period := case when v_first_reward then 'first' else private.repeat_period_key(v_interval, v_today) end;
    v_key := case when s.tier = 'small' then 'small:' else 'spot:' end || s.spot_id || ':' || v_period;
    insert into public.spot_rewards (user_id, reward_key, kind, reward_date, spot_id, osm_id, place_name, coins, verified, reward_period_key)
    values (p_uid, v_key, case when s.tier = 'small' then 'small' else 'spot' end, v_today, s.spot_id,
            case when s.source = 'osm' then s.source_id end, case when s.tier = 'small' then left(s.name, 60) end,
            v_coins, not v_demo, v_period)
    on conflict do nothing;
    if found then
      v_awarded := v_coins;
      if s.tier = 'small' then v_count := v_count + 1; end if;
      if v_coins > 0 then perform private.add_coins(p_uid, v_coins, 'spot_reward', v_key); end if;
      v_next := private.spot_next_claim_at(p_uid, s, r, v_today);
    else
      v_claimed := true;
    end if;
  end if;

  return jsonb_build_object(
    'status', 'success',
    'distanceM', v_distance,
    'visit', case when v_visit.spot_id is null then null else private.visit_json(v_visit) end,
    -- 012 から、チェックインでは限定アイテムを付けない（いつも null）
    'rewardItemId', null,
    'firstVisit', v_first_visit,
    'firstReward', v_awarded > 0 and v_first_reward,
    'tier', s.tier,
    'rewardCoins', v_awarded,
    'rewardInterval', v_interval,
    'alreadyClaimed', v_claimed,
    'limitReached', v_limit_reached,
    'nextRewardAt', case when v_next is null or v_next = 'infinity'::timestamptz then null else private.iso(v_next) end,
    'todayCount', case when s.tier = 'small' then v_count end,
    'dailyLimit', case when s.tier = 'small' then r.daily_claim_limit end,
    'balance', private.balance_json(p_uid)
  );
end;
$$;

-- 訪れた中・大スポットの限定アイテムを、みかんポイントで交換する。
-- すでに持っていれば何もしない（ポイントは減らない）。訪れていない・ポイントが足りないときは止める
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
      'みかんポイントが足りません。あと ' || (v_price - v_points) || ' ポイント（約 ' || ((v_price - v_points) * 10) || ' 歩）で交換できます。');
  end if;
  perform private.add_mikan_points(v_uid, -v_price, 'item_exchange', s.reward_item_id);
  insert into public.inventory (user_id, item_id, acquired_via) values (v_uid, s.reward_item_id, 'spot')
  on conflict (user_id, item_id) do nothing;
  return jsonb_build_object('itemId', s.reward_item_id, 'exchanged', true, 'alreadyOwned', false, 'cost', v_price,
                            'balance', private.balance_json(v_uid));
end;
$$;

-- ---- 権限 ----
revoke all on function public.exchange_spot_item(text) from public, anon, authenticated;
grant execute on function public.exchange_spot_item(text) to authenticated;
revoke all on all functions in schema private from public, anon, authenticated;
