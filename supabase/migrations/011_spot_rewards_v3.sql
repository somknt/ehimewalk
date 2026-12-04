-- =============================================================================
-- EhimeWalk：011 スポットの報酬を「初回」と「再獲得」に分ける（2026-12-02 決定）。009 のあとに実行する。2 回実行しても壊れない
--
-- | ランク | 初回     | 再獲得 | 再獲得の条件                                              |
-- |--------|----------|--------|-----------------------------------------------------------|
-- | 小     | 25 コイン | 20 コイン | 前に受け取ってから 10 時間あける（1 日 10 か所まで）       |
-- | 中     | 100 コイン | 75 コイン | 前に受け取ってから 3 日（72 時間）あけ、さらに 1 週間（月曜始まり）に 1 回 |
-- | 大     | 200 コイン | 150 コイン | 月が替わったら 1 回（日本時間の月の初めにリセット）          |
--
-- - 初回：小は、そのスポットではじめて報酬を受け取るとき。中・大は、はじめて訪れたとき（限定アイテムもこのときだけ）
-- - 値は public.spot_reward_rules で変えられる（first_coin_reward・coin_reward・repeat_min_hours・reward_interval）
-- - すでに中・大スポットを訪れていた人には、そのスポットの限定アイテムを配る（009 で限定アイテムが付いたスポットのため）
-- - データは消さない
-- - 012 を実行したあとは、実行し直さない（チェックインが限定アイテムを無料で配る形に戻るため、下で止める）
-- =============================================================================

-- 012 を実行済みなら、ここで止める（このあとの文は実行されない）
do $$
begin
  if exists (select 1 from information_schema.columns
              where table_schema = 'public' and table_name = 'coin_balances' and column_name = 'mikan_points') then
    raise exception '011 は、012 を実行したあとは実行し直せません'
      using hint = 'チェックインが限定アイテムを無料で配る形に戻るためです。関数を作り直したいときは、012 を実行し直してください。';
  end if;
end;
$$;

-- ---- 設定の表を広げる ----

alter table public.spot_reward_rules add column if not exists first_coin_reward integer;
alter table public.spot_reward_rules add column if not exists repeat_min_hours integer;
alter table public.spot_reward_rules drop constraint if exists spot_reward_rules_reward_interval_check;
alter table public.spot_reward_rules drop constraint if exists spot_reward_rules_v3_check;
-- reward_interval：再獲得を 1 回に限る期間（none：期間の制限なし / daily / weekly / monthly / once：再獲得なし）
alter table public.spot_reward_rules add constraint spot_reward_rules_v3_check check (
  reward_interval in ('none', 'daily', 'weekly', 'monthly', 'once')
  and (first_coin_reward is null or first_coin_reward between 0 and 1000)
  and (repeat_min_hours is null or repeat_min_hours between 0 and 8760));
comment on column public.spot_reward_rules.first_coin_reward is '初回の報酬（コイン）';
comment on column public.spot_reward_rules.coin_reward is '再獲得の報酬（コイン）';
comment on column public.spot_reward_rules.repeat_min_hours is '再獲得までにあける時間（前に受け取ってから）';
comment on column public.spot_reward_rules.reward_interval is '再獲得を 1 回に限る期間（none / daily / weekly / monthly / once）';

update public.spot_reward_rules set first_coin_reward = 25, coin_reward = 20, repeat_min_hours = 10, reward_interval = 'none', updated_at = pg_catalog.now()
 where tier = 'small';
update public.spot_reward_rules set first_coin_reward = 100, coin_reward = 75, repeat_min_hours = 72, reward_interval = 'weekly', updated_at = pg_catalog.now()
 where tier = 'medium';
update public.spot_reward_rules set first_coin_reward = 200, coin_reward = 150, repeat_min_hours = null, reward_interval = 'monthly', updated_at = pg_catalog.now()
 where tier = 'large';
alter table public.spot_reward_rules alter column first_coin_reward set not null;

-- スポットごとの上書き（null なら設定の値）
alter table public.spots add column if not exists first_coin_reward integer;
alter table public.spots add column if not exists repeat_min_hours integer;
alter table public.spots drop constraint if exists spots_reward_override_check;
alter table public.spots add constraint spots_reward_override_check check (
  (coin_reward is null or coin_reward between 0 and 1000)
  and (first_coin_reward is null or first_coin_reward between 0 and 1000)
  and (repeat_min_hours is null or repeat_min_hours between 0 and 8760)
  and (reward_interval is null or reward_interval in ('none', 'daily', 'weekly', 'monthly', 'once')));

-- ---- 共通の処理 ----

-- 期間のはじめの日（none は期間の制限なし）
create or replace function private.reward_period_start(p_interval text, p_today date)
returns date language sql immutable set search_path = '' as $$
  select case p_interval
    when 'daily' then p_today
    when 'weekly' then private.week_start(p_today)
    when 'monthly' then pg_catalog.date_trunc('month', p_today)::date
    when 'once' then '-infinity'::date
    else 'infinity'::date end;
$$;

-- 次の期間のはじめ（日本時間の 0 時）
create or replace function private.next_period_start(p_interval text, p_today date)
returns timestamptz language sql immutable set search_path = '' as $$
  select case p_interval
    when 'daily' then (p_today + 1)::timestamp at time zone 'Asia/Tokyo'
    when 'weekly' then (private.week_start(p_today) + 7)::timestamp at time zone 'Asia/Tokyo'
    when 'monthly' then (pg_catalog.date_trunc('month', p_today) + interval '1 month')::timestamp at time zone 'Asia/Tokyo'
    when 'once' then 'infinity'::timestamptz
    else '-infinity'::timestamptz end;
$$;

-- このスポットで最後に報酬を受け取った日時と日付（006・008 の記録、OSM のお店の記録も見る）
create or replace function private.last_spot_reward(p_user_id uuid, s public.spots)
returns table (claimed_at timestamptz, claimed_date date) language sql stable set search_path = '' as $$
  select r.created_at, r.reward_date from public.spot_rewards r
   where r.user_id = p_user_id
     and (r.spot_id = s.spot_id or (s.source = 'osm' and s.source_id is not null and r.osm_id = s.source_id))
   order by r.created_at desc limit 1;
$$;

/*
 * 次に再獲得できる日時。null は「まだ受け取ったことがない（初回の報酬になる）」
 * - 前に受け取ってから repeat_min_hours 時間あける
 * - reward_interval の期間に受け取っていれば、次の期間のはじめまで待つ
 */
create or replace function private.spot_next_claim_at(p_user_id uuid, s public.spots, r public.spot_reward_rules, p_today date)
returns timestamptz language plpgsql stable set search_path = '' as $$
declare
  v_last_at timestamptz;
  v_last_date date;
  v_interval text := coalesce(s.reward_interval, r.reward_interval);
  v_hours integer := coalesce(s.repeat_min_hours, r.repeat_min_hours, 0);
  v_next timestamptz;
begin
  select claimed_at, claimed_date into v_last_at, v_last_date from private.last_spot_reward(p_user_id, s);
  if v_last_at is null then return null; end if;
  v_next := v_last_at + pg_catalog.make_interval(hours => v_hours);
  if v_interval = 'once' then
    return 'infinity'::timestamptz;
  end if;
  if v_interval <> 'none' and v_last_date >= private.reward_period_start(v_interval, p_today) then
    v_next := greatest(v_next, private.next_period_start(v_interval, p_today));
  end if;
  return v_next;
end;
$$;

-- 再獲得の期間キー（同じスポットの同じ期間の記録を 1 件にする）
create or replace function private.repeat_period_key(p_interval text, p_today date)
returns text language sql stable set search_path = '' as $$
  select case p_interval
    when 'daily' then 'D:' || private.date_key(p_today)
    when 'weekly' then 'W:' || private.date_key(private.week_start(p_today))
    when 'monthly' then 'M:' || pg_catalog.to_char(p_today, 'YYYY-MM')
    else 'H:' || pg_catalog.to_char(pg_catalog.now() at time zone 'Asia/Tokyo', 'YYYYMMDDHH24MISS') end;
$$;

/*
 * チェックインの本体（大・中・小に共通。008 を置き換える）。
 * 判定・訪問の記録・限定アイテム・コインを 1 つのトランザクションで行う。戻り値は 008 と同じ項目に firstReward を足したもの
 */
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
  v_item text := null;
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

  -- 初回の訪問の記録と限定アイテム（中・大だけ）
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
      if s.reward_item_id is not null then
        insert into public.inventory (user_id, item_id, acquired_via) values (p_uid, s.reward_item_id, 'spot')
        on conflict (user_id, item_id) do nothing;
        v_item := s.reward_item_id;
      end if;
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
    'rewardItemId', v_item,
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

-- 取り込み前のお店（006 の small_spots）：一時的なスポットの行を作って、同じ本体で判定する。
-- spot_rewards.spot_id は public.spots を参照するため、記録には spot_id を入れず osm_id だけを入れる
create or replace function private.legacy_small_check_in(
  p_uid uuid, s public.spots, p_latitude double precision, p_longitude double precision, p_accuracy_m double precision,
  p_demo_location boolean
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
  v_next timestamptz;
  v_first boolean;
  v_coins integer;
  v_key text;
  v_count integer;
begin
  select * into r from public.spot_reward_rules where tier = 'small';
  if v_demo then
    perform private.require_demo(p_uid);
    v_lat := s.latitude; v_lng := s.longitude; v_acc := 10;
  else
    v_lat := p_latitude; v_lng := p_longitude; v_acc := p_accuracy_m;
  end if;
  if not private.valid_lat_lng(v_lat, v_lng) then perform private.fail('invalid_input', '位置情報が正しくありません。'); end if;
  if v_acc is null or v_acc = 'NaN'::float8 or v_acc < 0 or v_acc > r.max_accuracy_m then
    return jsonb_build_object('status', 'low_accuracy',
                              'accuracyM', case when v_acc is null or v_acc = 'NaN'::float8 or v_acc = 'Infinity'::float8 then null
                                                else round(v_acc::numeric) end);
  end if;
  v_distance := private.distance_m(s.latitude, s.longitude, v_lat, v_lng);
  v_allowed := r.default_radius_m + least(v_acc, r.accuracy_allowance_m)::integer;
  if v_distance > v_allowed then
    return jsonb_build_object('status', 'too_far', 'distanceM', v_distance, 'allowedM', v_allowed);
  end if;
  perform private.lock_user(p_uid);
  v_count := private.small_claims_today(p_uid, v_today);
  v_next := private.spot_next_claim_at(p_uid, s, r, v_today);
  v_first := v_next is null;
  if not v_first and v_next > pg_catalog.now() then
    return jsonb_build_object('status', 'success', 'distanceM', v_distance, 'rewardCoins', 0, 'alreadyToday', true,
                              'todayCount', v_count, 'dailyLimit', r.daily_claim_limit, 'nextRewardAt', private.iso(v_next));
  end if;
  if r.daily_claim_limit is not null and v_count >= r.daily_claim_limit then
    return jsonb_build_object('status', 'limit_reached', 'todayCount', v_count, 'dailyLimit', r.daily_claim_limit);
  end if;
  v_coins := case when v_first then r.first_coin_reward else r.coin_reward end;
  v_key := 'small:' || s.source_id || ':' || case when v_first then 'first' else private.repeat_period_key(r.reward_interval, v_today) end;
  insert into public.spot_rewards (user_id, reward_key, kind, reward_date, osm_id, place_name, coins, verified, reward_period_key)
  values (p_uid, v_key, 'small', v_today, s.source_id, left(s.name, 60), v_coins, not v_demo,
          case when v_first then 'first' else private.repeat_period_key(r.reward_interval, v_today) end)
  on conflict do nothing;
  if not found then
    return jsonb_build_object('status', 'success', 'distanceM', v_distance, 'rewardCoins', 0, 'alreadyToday', true,
                              'todayCount', v_count, 'dailyLimit', r.daily_claim_limit);
  end if;
  if v_coins > 0 then perform private.add_coins(p_uid, v_coins, 'spot_reward', v_key); end if;
  return jsonb_build_object('status', 'success', 'distanceM', v_distance, 'rewardCoins', v_coins, 'alreadyToday', false,
                            'todayCount', v_count + 1, 'dailyLimit', r.daily_claim_limit,
                            'nextRewardAt', private.iso(private.spot_next_claim_at(p_uid, s, r, v_today)),
                            'balance', private.balance_json(p_uid));
end;
$$;

-- 小スポットの状況（claimedToday は、いまは報酬を受け取れないお店。10 時間あけるため、今日受け取ったお店とは限らない）
create or replace function public.get_small_spot_status()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_uid();
  v_ids text[];
  r public.spot_reward_rules;
begin
  select * into r from public.spot_reward_rules where tier = 'small';
  select coalesce(array_agg(distinct osm_id), '{}') into v_ids
    from public.spot_rewards
   where user_id = v_uid and kind = 'small' and osm_id is not null
     and created_at > pg_catalog.now() - pg_catalog.make_interval(hours => coalesce(r.repeat_min_hours, 24));
  return jsonb_build_object('claimedToday', to_jsonb(v_ids), 'todayCount', private.small_claims_today(v_uid, private.jst_today()),
                            'dailyLimit', r.daily_claim_limit);
end;
$$;

-- 指定したスポット（200 件まで）の自分の状況。rewardCoins は次に受け取れる額（初回か再獲得か）
create or replace function public.get_spot_statuses(p_spot_ids text[])
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_uid();
  v_today date := private.jst_today();
  v_small_count integer;
  v_small_limit integer;
begin
  if p_spot_ids is null or cardinality(p_spot_ids) > 200 then
    perform private.fail('invalid_input', 'スポットの指定が正しくありません。');
  end if;
  v_small_count := private.small_claims_today(v_uid, v_today);
  select daily_claim_limit into v_small_limit from public.spot_reward_rules where tier = 'small';
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'spotId', s.spot_id,
      'visitedAt', private.iso(v.visited_at),
      'firstReward', f.first,
      'rewardCoins', case when f.first then coalesce(s.first_coin_reward, r.first_coin_reward) else coalesce(s.coin_reward, r.coin_reward) end,
      'rewardInterval', coalesce(s.reward_interval, r.reward_interval),
      'claimable', s.is_active and (f.first or n.next_at is null or n.next_at <= pg_catalog.now())
                   and not (s.tier = 'small' and v_small_limit is not null and v_small_count >= v_small_limit),
      'nextRewardAt', case when not f.first and n.next_at > pg_catalog.now() and n.next_at <> 'infinity'::timestamptz then private.iso(n.next_at) end
    ))
      from public.spots s
      join public.spot_reward_rules r on r.tier = s.tier
      left join public.visits v on v.user_id = v_uid and v.spot_id = s.spot_id
      cross join lateral (select private.spot_next_claim_at(v_uid, s, r, v_today) as next_at) n
      cross join lateral (select case when s.tier = 'small' then n.next_at is null else v.spot_id is null end as first) f
     where s.spot_id = any (p_spot_ids)
  ), '[]'::jsonb);
end;
$$;

-- ---- すでに訪れていた人に、限定アイテムを配る（009 で限定アイテムが付いたスポット。持っていれば何もしない） ----
insert into public.inventory (user_id, item_id, acquired_via)
select v.user_id, s.reward_item_id, 'spot'
  from public.visits v
  join public.spots s on s.spot_id = v.spot_id
 where s.reward_item_id is not null and s.tier in ('large', 'medium')
on conflict (user_id, item_id) do nothing;

-- ---- 大スポットのうち、愛媛を代表する 3 か所の限定アイテムは SSR にする ----
update public.items set rarity = 'SSR'
 where item_id in ('top_ehime_38206_01', 'accessory_ehime_38386_01', 'accessory_ehime_38202_02') and acquisition = 'spot';

-- ---- 権限 ----
revoke all on function public.get_small_spot_status() from public, anon, authenticated;
grant execute on function public.get_small_spot_status() to authenticated;
revoke all on function public.get_spot_statuses(text[]) from public, anon, authenticated;
grant execute on function public.get_spot_statuses(text[]) to authenticated;
revoke all on all functions in schema private from public, anon, authenticated;
