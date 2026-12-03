-- =============================================================================
-- EhimeWalk：008 愛媛県全域の 3 段階スポット（大・中・小）と、設定で変えられる報酬
-- 007 のあとに実行する。2 回実行しても壊れない。データは消さない（訪問・アイテム・コイン・アカウントはそのまま）
-- 中・大スポットのデータは 009、小スポット（OSM）のデータは 010。どちらも 008 のあとに実行する
--
-- しくみ（docs と .kiro/specs/ehime-spot-expansion/design.md を参照）
-- - public.spots に、小スポットも含めたすべてのスポットを入れる（tier：small / medium / large）
-- - 報酬の額・受け取れる間隔・チェックイン半径・GPS 誤差の扱い・1 日の上限は public.spot_reward_rules（設定）で決める。
--   スポットごとに coin_reward・reward_interval・checkin_radius_m で上書きできる
--   仮の設定：小 10 コイン・同じスポットは 1 日 1 回・1 日 10 か所まで / 中 30 コイン・1 週間に 1 回 / 大 100 コイン・初回だけ
-- - 限定アイテム（中・大）は、はじめて訪れたときだけ付与する（visits ＝ 初回の訪問の記録。小スポットは visits に入れない）
-- - 受け取った報酬は public.spot_rewards に記録し、同じ期間（日本時間の日・月曜始まりの週・初回）の二重受け取りを、
--   ユーザーごとのロック（private.lock_user）と一意制約の両方で防ぐ
-- - 判定（距離・GPS の誤差・受け取り済みか）はすべてサーバーで行う。利用者の現在地は判定にだけ使い、保存しない
-- - 位置情報の偽装は完全には防げない（GPS の誤差 200m 超の拒否・距離の判定・1 日の上限で被害を小さくする）
-- - 011 を実行したあとは、実行し直さない（報酬の関数が 008 の古い規則に戻るため、下で止める）
-- =============================================================================

-- 011 を実行済みなら、ここで止める（このあとの文は実行されない）
do $$
begin
  if exists (select 1 from information_schema.columns
              where table_schema = 'public' and table_name = 'spot_reward_rules' and column_name = 'first_coin_reward') then
    raise exception '008 は、011 を実行したあとは実行し直せません'
      using hint = '報酬の関数が古い規則に戻るためです。関数を作り直したいときは、011 を実行し直してください。';
  end if;
end;
$$;

-- -----------------------------------------------------------------------------
-- 1. スポットマスタ（public.spots）を広げる
-- -----------------------------------------------------------------------------

alter table public.spots add column if not exists region text;
alter table public.spots add column if not exists category text;
alter table public.spots add column if not exists coin_reward integer;
alter table public.spots add column if not exists reward_interval text;
alter table public.spots add column if not exists description text;
alter table public.spots add column if not exists source text not null default 'manual';
alter table public.spots add column if not exists source_id text;
alter table public.spots add column if not exists source_url text;
alter table public.spots add column if not exists verified_at timestamptz;
alter table public.spots add column if not exists is_active boolean not null default true;
alter table public.spots add column if not exists created_at timestamptz not null default now();
alter table public.spots add column if not exists updated_at timestamptz not null default now();

-- 大・中に加えて、小を入れられるようにする
alter table public.spots drop constraint if exists spots_tier_check;
alter table public.spots add constraint spots_tier_check check (tier in ('large', 'medium', 'small'));
do $$
begin
  -- 小スポットには限定アイテムがない
  alter table public.spots add constraint spots_small_no_item_check check (tier <> 'small' or reward_item_id is null);
exception when duplicate_object then null;
end $$;
do $$
begin
  alter table public.spots add constraint spots_reward_override_check check (
    (coin_reward is null or coin_reward between 0 and 1000)
    and (reward_interval is null or reward_interval in ('daily', 'weekly', 'once')));
exception when duplicate_object then null;
end $$;
do $$
begin
  alter table public.spots add constraint spots_source_check check (source in ('manual', 'research', 'osm', 'municipal_open_data'));
exception when duplicate_object then null;
end $$;
do $$
begin
  alter table public.spots add constraint spots_text_length_check check (
    char_length(name) between 1 and 80 and (description is null or char_length(description) <= 400)
    and (category is null or category ~ '^[a-z_]{2,32}$'));
exception when duplicate_object then null;
end $$;

-- 既存の 13 か所に地方と分類を入れる（ID・座標・半径・限定アイテムは変えない）
update public.spots set region = case municipality_code
    when '38201' then '中予' when '38210' then '中予' when '38215' then '中予' when '38386' then '中予' when '38401' then '中予' when '38402' then '中予'
    when '38202' then '東予' when '38205' then '東予' when '38206' then '東予' when '38213' then '東予' when '38356' then '東予'
    else '南予' end
 where region is null;
update public.spots set category = case
    when 'castle' = any (tags) or '城' = any (tags) then 'castle'
    when '温泉' = any (tags) then 'onsen'
    when '寺' = any (tags) then 'temple'
    when kind = 'culture' then 'museum'
    else 'landmark' end
 where category is null;

-- 同じ取得元の施設を 2 回入れない（OSM・自治体のオープンデータ）
create unique index if not exists spots_source_unique_idx on public.spots (source, source_id)
  where source in ('osm', 'municipal_open_data') and source_id is not null;
-- 地図の表示範囲（緯度・経度の範囲）での検索。小スポットが数万件になっても速く引けるよう、ランクごとに分ける
create index if not exists spots_bbox_idx on public.spots (tier, latitude, longitude) where is_active;
create index if not exists spots_municipality_idx on public.spots (municipality_code, tier) where is_active;

-- -----------------------------------------------------------------------------
-- 2. 報酬の設定（ゲームバランスを変えるときは、この表を更新する。コードは直さない）
-- -----------------------------------------------------------------------------

create table if not exists public.spot_reward_rules (
  tier text primary key check (tier in ('large', 'medium', 'small')),
  coin_reward integer not null check (coin_reward between 0 and 1000),
  -- daily：日本時間の 1 日に 1 回 / weekly：月曜始まりの 1 週間に 1 回 / once：はじめての訪問だけ
  reward_interval text not null check (reward_interval in ('daily', 'weekly', 'once')),
  default_radius_m integer not null check (default_radius_m between 10 and 1000),
  -- GPS の誤差として、半径に足してよい距離の上限
  accuracy_allowance_m integer not null check (accuracy_allowance_m between 0 and 200),
  -- これより誤差が大きい位置ではチェックインできない
  max_accuracy_m integer not null default 200 check (max_accuracy_m between 10 and 200),
  -- 1 日に報酬を受け取れるスポットの数（null は上限なし）
  daily_claim_limit integer check (daily_claim_limit is null or daily_claim_limit between 1 and 1000),
  updated_at timestamptz not null default now()
);
insert into public.spot_reward_rules (tier, coin_reward, reward_interval, default_radius_m, accuracy_allowance_m, max_accuracy_m, daily_claim_limit) values
  ('large', 100, 'once', 150, 50, 200, null),
  ('medium', 30, 'weekly', 100, 50, 200, null),
  ('small', 10, 'daily', 50, 30, 200, 10)
on conflict (tier) do nothing;

alter table public.spot_reward_rules enable row level security;
drop policy if exists spot_reward_rules_read on public.spot_reward_rules;
create policy spot_reward_rules_read on public.spot_reward_rules for select to anon, authenticated using (true);
revoke all on table public.spot_reward_rules from anon, authenticated;
grant select on table public.spot_reward_rules to anon, authenticated;

-- -----------------------------------------------------------------------------
-- 3. 報酬の受け取り記録（public.spot_rewards）を広げる
-- -----------------------------------------------------------------------------

-- 期間のキー：D:2026-12-02（日）/ W:2026-11-30（その週の月曜）/ once（初回）。006 の記録は null のまま
alter table public.spot_rewards add column if not exists reward_period_key text;
-- 小スポットの OSM の ID に relation を許す
alter table public.spot_rewards drop constraint if exists spot_rewards_osm_id_check;
alter table public.spot_rewards add constraint spot_rewards_osm_id_check
  check (osm_id is null or osm_id ~ '^(node|way|relation)/[0-9]{1,12}$');
-- 同じスポットの同じ期間の報酬は 1 回だけ
create unique index if not exists spot_rewards_period_unique_idx on public.spot_rewards (user_id, spot_id, reward_period_key)
  where spot_id is not null and reward_period_key is not null;
create index if not exists spot_rewards_spot_idx on public.spot_rewards (user_id, spot_id, reward_date desc) where spot_id is not null;

-- コインの台帳でも、スポットの報酬の二重付与を防ぐ（重複がすでにあれば作らず、知らせる）
do $$
begin
  if exists (select 1 from public.coin_transactions where reason = 'spot_reward' and ref_key is not null
              group by user_id, ref_key having count(*) > 1) then
    raise notice 'coin_transactions にスポット報酬の重複があるため、一意のインデックスは作りませんでした';
  else
    create unique index if not exists coin_transactions_spot_reward_once_idx
      on public.coin_transactions (user_id, ref_key) where reason = 'spot_reward' and ref_key is not null;
  end if;
end $$;

-- -----------------------------------------------------------------------------
-- 4. 共通の処理
-- -----------------------------------------------------------------------------

-- 期間のはじめの日（once は、どの日でも同じ期間）
create or replace function private.reward_period_start(p_interval text, p_today date)
returns date language sql immutable set search_path = '' as $$
  select case p_interval when 'daily' then p_today when 'weekly' then private.week_start(p_today) else '-infinity'::date end;
$$;

create or replace function private.reward_period_key(p_interval text, p_today date)
returns text language sql immutable set search_path = '' as $$
  select case p_interval
    when 'daily' then 'D:' || private.date_key(p_today)
    when 'weekly' then 'W:' || private.date_key(private.week_start(p_today))
    else 'once' end;
$$;

-- 次に報酬を受け取れる日時（日本時間の 0 時。初回だけのスポットは null）
create or replace function private.next_reward_at(p_interval text, p_today date)
returns timestamptz language sql immutable set search_path = '' as $$
  select case p_interval
    when 'daily' then (p_today + 1)::timestamp at time zone 'Asia/Tokyo'
    when 'weekly' then (private.week_start(p_today) + 7)::timestamp at time zone 'Asia/Tokyo'
    else null end;
$$;

-- このスポットの、この期間の報酬をすでに受け取ったか（006 の記録・OSM のお店の記録も見る）
create or replace function private.reward_claimed(p_user_id uuid, s public.spots, p_interval text, p_today date)
returns boolean language sql stable set search_path = '' as $$
  select exists (
    select 1 from public.spot_rewards r
     where r.user_id = p_user_id
       and (r.spot_id = s.spot_id or (s.source = 'osm' and r.osm_id = s.source_id))
       and r.reward_date >= private.reward_period_start(p_interval, p_today)
       and (p_interval <> 'once' or r.reward_period_key = 'once' or r.kind = 'spot')
  );
$$;

-- 今日、報酬を受け取った小スポットの数（006 の記録も数える）
create or replace function private.small_claims_today(p_user_id uuid, p_today date)
returns integer language sql stable set search_path = '' as $$
  select count(*)::integer from public.spot_rewards where user_id = p_user_id and kind = 'small' and reward_date = p_today;
$$;

/*
 * チェックインの本体（大・中・小に共通）。判定・訪問の記録・限定アイテム・コインを 1 つのトランザクションで行う。
 * 返す JSON は CheckInResult（frontend/src/api/types.ts）に、次の項目を足したもの：
 *   rewardInterval / alreadyClaimed / limitReached / nextRewardAt / todayCount / dailyLimit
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
  v_coins integer;
  v_key text;
  v_period text;
  v_visit public.visits;
  v_first boolean := false;
  v_item text := null;
  v_quest_id uuid;
  v_via public.visit_via := 'list';
  v_awarded integer := 0;
  v_claimed boolean;
  v_limit_reached boolean := false;
  v_count integer;
begin
  if not s.is_active then
    perform private.fail('not_found', 'このスポットは、いまはチェックインできません（閉館・休館など）。');
  end if;
  select * into r from public.spot_reward_rules where tier = s.tier;
  if not found then perform private.fail('server_error', '報酬の設定がありません。'); end if;

  if v_demo then
    -- デモ用チェックイン（現地確認なし）はデモ用アカウントだけ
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

  -- ハバーサイン式の距離。半径はスポットごとの値（なければ設定の値）＋ GPS の誤差（上限あり）
  v_distance := private.distance_m(s.latitude, s.longitude, v_lat, v_lng);
  v_allowed := coalesce(s.checkin_radius_m, r.default_radius_m) + least(v_acc, r.accuracy_allowance_m)::integer;
  if v_distance > v_allowed then
    return jsonb_build_object('status', 'too_far', 'distanceM', v_distance, 'allowedM', v_allowed);
  end if;

  -- ここから先は、同じユーザーの処理を 1 つずつ行う（連打・再送・複数端末の同時実行）
  perform private.lock_user(p_uid);
  v_interval := coalesce(s.reward_interval, r.reward_interval);
  v_coins := coalesce(s.coin_reward, r.coin_reward);

  -- 初回の訪問の記録と限定アイテム（中・大だけ。小スポットは図鑑の対象外なので記録しない）
  if s.tier <> 'small' then
    select * into v_visit from public.visits where user_id = p_uid and spot_id = s.spot_id;
    if not found then
      -- AI 経由と認めるのは、サーバーが本人に提案したクエストに、このスポットが含まれるときだけ
      if p_via = 'ai_quest' and p_quest_id ~ '^[0-9a-fA-F-]{36}$' then
        select quest_id into v_quest_id from public.ai_quests
         where quest_id = p_quest_id::uuid and user_id = p_uid and s.spot_id = any (spot_ids);
        if v_quest_id is not null then v_via := 'ai_quest'; end if;
      end if;
      insert into public.visits (user_id, spot_id, via, quest_id, verified)
      values (p_uid, s.spot_id, v_via, v_quest_id, not v_demo)
      returning * into v_visit;
      v_first := true;
      if s.reward_item_id is not null then
        insert into public.inventory (user_id, item_id, acquired_via) values (p_uid, s.reward_item_id, 'spot')
        on conflict (user_id, item_id) do nothing;
        v_item := s.reward_item_id;
      end if;
    end if;
  end if;

  -- コインの報酬（同じ期間に 1 回。初回だけのスポットは、はじめての訪問のときだけ）
  v_claimed := private.reward_claimed(p_uid, s, v_interval, v_today);
  if v_interval = 'once' and s.tier <> 'small' and not v_first then
    v_claimed := true;
  end if;
  v_count := private.small_claims_today(p_uid, v_today);
  if not v_claimed and s.tier = 'small' and r.daily_claim_limit is not null and v_count >= r.daily_claim_limit then
    v_limit_reached := true;
  end if;
  if not v_claimed and not v_limit_reached then
    v_period := private.reward_period_key(v_interval, v_today);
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
    else
      v_claimed := true;
    end if;
  end if;

  return jsonb_build_object(
    'status', 'success',
    'distanceM', v_distance,
    'visit', case when v_visit.spot_id is null then null else private.visit_json(v_visit) end,
    'rewardItemId', v_item,
    'firstVisit', v_first,
    'tier', s.tier,
    'rewardCoins', v_awarded,
    'rewardInterval', v_interval,
    'alreadyClaimed', v_claimed,
    'limitReached', v_limit_reached,
    'nextRewardAt', case when v_awarded > 0 or v_claimed then private.iso(private.next_reward_at(v_interval, v_today)) end,
    'todayCount', case when s.tier = 'small' then v_count end,
    'dailyLimit', case when s.tier = 'small' then r.daily_claim_limit end,
    'balance', private.balance_json(p_uid)
  );
end;
$$;

-- -----------------------------------------------------------------------------
-- 5. RPC
-- -----------------------------------------------------------------------------

-- 大・中・小スポットのチェックイン（006 の check_in を置き換える。引数は同じ。戻り値に項目を足しただけ）
create or replace function public.check_in(
  p_spot_id text, p_latitude double precision, p_longitude double precision, p_accuracy_m double precision,
  p_via text default 'list', p_quest_id text default null, p_demo_location boolean default false
)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_uid();
  s public.spots;
begin
  select * into s from public.spots where spot_id = p_spot_id;
  if not found then perform private.fail('not_found', 'スポットが見つかりません。'); end if;
  return private.spot_check_in(v_uid, s, p_latitude, p_longitude, p_accuracy_m, p_via, p_quest_id, p_demo_location);
end;
$$;

-- 小スポット（OSM のお店）のチェックイン（006 の check_in_small_spot を置き換える。いまの画面との互換のため）。
-- public.spots に取り込み済みのお店は新しい規則で、まだのお店は 006 の small_spots で判定する
create or replace function public.check_in_small_spot(
  p_osm_id text, p_latitude double precision, p_longitude double precision, p_accuracy_m double precision,
  p_demo_location boolean default false
)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_uid();
  s public.spots;
  sp public.small_spots;
  v_result jsonb;
begin
  select * into s from public.spots where source = 'osm' and source_id = p_osm_id and tier = 'small';
  if not found then
    -- まだ取り込んでいないお店：006 のお店のデータから、小スポットとして判定する（ID は osm_<種類>_<番号>）
    select * into sp from public.small_spots where osm_id = p_osm_id;
    if not found then perform private.fail('not_found', 'このお店は小スポットに登録されていません。'); end if;
    s.spot_id := 'osm_' || replace(sp.osm_id, '/', '_');
    s.name := sp.name;
    s.latitude := sp.latitude;
    s.longitude := sp.longitude;
    s.tier := 'small';
    s.source := 'osm';
    s.source_id := sp.osm_id;
    s.is_active := true;
    s.checkin_radius_m := null;
    -- spot_rewards.spot_id は public.spots を参照するため、取り込み前のお店は spot_id を入れずに記録する
    return private.legacy_small_check_in(v_uid, s, p_latitude, p_longitude, p_accuracy_m, p_demo_location);
  end if;
  v_result := private.spot_check_in(v_uid, s, p_latitude, p_longitude, p_accuracy_m, 'list', null, p_demo_location);
  if v_result ->> 'status' <> 'success' then return v_result; end if;
  if (v_result ->> 'limitReached')::boolean then
    return jsonb_build_object('status', 'limit_reached', 'todayCount', v_result -> 'todayCount', 'dailyLimit', v_result -> 'dailyLimit');
  end if;
  return jsonb_build_object('status', 'success', 'distanceM', v_result -> 'distanceM', 'rewardCoins', v_result -> 'rewardCoins',
                            'alreadyToday', v_result -> 'alreadyClaimed', 'todayCount', v_result -> 'todayCount',
                            'dailyLimit', v_result -> 'dailyLimit', 'balance', v_result -> 'balance');
end;
$$;

-- 取り込み前のお店（006 の small_spots）のチェックイン。spot_id を持たない記録にする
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
  if exists (select 1 from public.spot_rewards where user_id = p_uid and kind = 'small' and osm_id = s.source_id and reward_date = v_today) then
    return jsonb_build_object('status', 'success', 'distanceM', v_distance, 'rewardCoins', 0, 'alreadyToday', true,
                              'todayCount', v_count, 'dailyLimit', r.daily_claim_limit);
  end if;
  if r.daily_claim_limit is not null and v_count >= r.daily_claim_limit then
    return jsonb_build_object('status', 'limit_reached', 'todayCount', v_count, 'dailyLimit', r.daily_claim_limit);
  end if;
  v_key := 'small:' || s.source_id || ':' || private.date_key(v_today);
  insert into public.spot_rewards (user_id, reward_key, kind, reward_date, osm_id, place_name, coins, verified, reward_period_key)
  values (p_uid, v_key, 'small', v_today, s.source_id, left(s.name, 60), r.coin_reward, not v_demo, private.reward_period_key('daily', v_today))
  on conflict do nothing;
  if not found then
    return jsonb_build_object('status', 'success', 'distanceM', v_distance, 'rewardCoins', 0, 'alreadyToday', true,
                              'todayCount', v_count, 'dailyLimit', r.daily_claim_limit);
  end if;
  if r.coin_reward > 0 then perform private.add_coins(p_uid, r.coin_reward, 'spot_reward', v_key); end if;
  return jsonb_build_object('status', 'success', 'distanceM', v_distance, 'rewardCoins', r.coin_reward, 'alreadyToday', false,
                            'todayCount', v_count + 1, 'dailyLimit', r.daily_claim_limit, 'balance', private.balance_json(p_uid));
end;
$$;

-- 006 の get_small_spot_status を置き換える（上限を設定から読む）
create or replace function public.get_small_spot_status()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_uid();
  v_ids text[];
  v_limit integer;
begin
  select daily_claim_limit into v_limit from public.spot_reward_rules where tier = 'small';
  select coalesce(array_agg(osm_id order by created_at) filter (where osm_id is not null), '{}') into v_ids
    from public.spot_rewards where user_id = v_uid and kind = 'small' and reward_date = private.jst_today();
  return jsonb_build_object('claimedToday', to_jsonb(v_ids), 'todayCount', private.small_claims_today(v_uid, private.jst_today()),
                            'dailyLimit', v_limit);
end;
$$;

/*
 * 地図の表示範囲のスポット（ログイン前でも読める公開情報だけ）。
 * - 小スポットは、狭い範囲（緯度・経度とも 0.25 度以内、約 25km）を見ているときだけ返す
 * - 1 回に返すのは p_limit 件まで（最大 2,000 件）。多すぎるときは truncated = true
 * - 返す形：{ spots: [[spot_id, name, tier, category, municipality_code, latitude, longitude, has_item], ...], truncated, smallOmitted }
 */
create or replace function public.get_spots_in_bbox(
  p_min_lat double precision, p_min_lng double precision, p_max_lat double precision, p_max_lng double precision,
  p_tiers text[] default null, p_limit integer default 1000
)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_tiers text[] := coalesce(p_tiers, array['large', 'medium', 'small']);
  v_limit integer := greatest(1, least(coalesce(p_limit, 1000), 2000));
  v_small_omitted boolean := false;
  v_rows jsonb;
  v_count integer;
begin
  if not (private.valid_lat_lng(p_min_lat, p_min_lng) and private.valid_lat_lng(p_max_lat, p_max_lng))
     or p_min_lat > p_max_lat or p_min_lng > p_max_lng or p_max_lat - p_min_lat > 3 or p_max_lng - p_min_lng > 3 then
    perform private.fail('invalid_input', '地図の範囲が正しくありません。');
  end if;
  if exists (select 1 from unnest(v_tiers) t where t not in ('large', 'medium', 'small')) then
    perform private.fail('invalid_input', 'スポットの種類が正しくありません。');
  end if;
  if 'small' = any (v_tiers) and (p_max_lat - p_min_lat > 0.25 or p_max_lng - p_min_lng > 0.25) then
    v_tiers := array_remove(v_tiers, 'small');
    v_small_omitted := true;
  end if;
  select coalesce(jsonb_agg(jsonb_build_array(spot_id, name, tier, category, municipality_code, latitude, longitude, reward_item_id is not null)
                            order by tier_order, spot_id), '[]'::jsonb), count(*)
    into v_rows, v_count
    from (
      select spot_id, name, tier, category, municipality_code, latitude, longitude, reward_item_id,
             case tier when 'large' then 0 when 'medium' then 1 else 2 end as tier_order
        from public.spots
       where is_active and tier = any (v_tiers)
         and latitude between p_min_lat and p_max_lat and longitude between p_min_lng and p_max_lng
       order by case tier when 'large' then 0 when 'medium' then 1 else 2 end, spot_id
       limit v_limit + 1
    ) x;
  if v_count > v_limit then
    v_rows := v_rows - v_limit;
  end if;
  return jsonb_build_object('spots', v_rows, 'truncated', v_count > v_limit, 'smallOmitted', v_small_omitted);
end;
$$;

-- 指定したスポット（200 件まで）の、自分のチェックイン状況（訪問済みか・いま報酬を受け取れるか・次に受け取れる日時）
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
      'rewardCoins', coalesce(s.coin_reward, r.coin_reward),
      'rewardInterval', coalesce(s.reward_interval, r.reward_interval),
      'claimable', s.is_active and not c.claimed
                   and not (s.tier = 'small' and v_small_limit is not null and v_small_count >= v_small_limit),
      'nextRewardAt', case when c.claimed then private.iso(private.next_reward_at(coalesce(s.reward_interval, r.reward_interval), v_today)) end
    ))
      from public.spots s
      join public.spot_reward_rules r on r.tier = s.tier
      left join public.visits v on v.user_id = v_uid and v.spot_id = s.spot_id
      cross join lateral (
        select case
          when coalesce(s.reward_interval, r.reward_interval) = 'once' and s.tier <> 'small' then v.spot_id is not null
          else private.reward_claimed(v_uid, s, coalesce(s.reward_interval, r.reward_interval), v_today) end as claimed
      ) c
     where s.spot_id = any (p_spot_ids)
  ), '[]'::jsonb);
end;
$$;

/*
 * 観光図鑑の集計（中・大スポットは地域のコレクション、小スポットは日常の活動の実績として分ける）
 * 新しいスポットを追加しても、有効な（is_active）スポットの数から計算し直すので、収集率は正しく出る
 */
create or replace function public.get_zukan_summary()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_uid();
begin
  return jsonb_build_object(
    'municipalities', coalesce((
      select jsonb_agg(jsonb_build_object(
        'municipalityCode', m.municipality_code,
        'municipality', m.municipality,
        'region', m.region,
        'largeTotal', m.large_total, 'largeVisited', m.large_visited,
        'mediumTotal', m.medium_total, 'mediumVisited', m.medium_visited,
        'itemsTotal', m.items_total, 'itemsOwned', m.items_owned
      ) order by m.municipality_code)
        from (
          select s.municipality_code, min(s.municipality) as municipality, min(s.region) as region,
                 count(*) filter (where s.tier = 'large') as large_total,
                 count(v.spot_id) filter (where s.tier = 'large') as large_visited,
                 count(*) filter (where s.tier = 'medium') as medium_total,
                 count(v.spot_id) filter (where s.tier = 'medium') as medium_visited,
                 count(s.reward_item_id) as items_total,
                 count(i.item_id) as items_owned
            from public.spots s
            left join public.visits v on v.user_id = v_uid and v.spot_id = s.spot_id
            left join public.inventory i on i.user_id = v_uid and i.item_id = s.reward_item_id
           where s.is_active and s.tier in ('large', 'medium')
           group by s.municipality_code
        ) m
    ), '[]'::jsonb),
    'visitedMunicipalities', (
      select count(distinct s.municipality_code) from public.visits v join public.spots s on s.spot_id = v.spot_id
       where v.user_id = v_uid and s.tier in ('large', 'medium')),
    'small', jsonb_build_object(
      'totalVisits', (select count(*) from public.spot_rewards where user_id = v_uid and kind = 'small'),
      'distinctPlaces', (select count(distinct coalesce(spot_id, osm_id)) from public.spot_rewards where user_id = v_uid and kind = 'small'),
      'thisWeek', (select count(*) from public.spot_rewards where user_id = v_uid and kind = 'small'
                    and reward_date >= private.week_start(private.jst_today()))
    )
  );
end;
$$;

-- 称号の「観光スポットに〇か所チェックイン」は、中・大スポットだけを数える（小スポットは visits に入らないが、念のため絞る）
create or replace function private.titles_json(p_user_id uuid)
returns jsonb language plpgsql stable set search_path = '' as $$
declare
  v_today date := private.jst_today();
  v_goal integer;
  v_visited integer;
  v_draws integer;
  v_goal_days integer;
  v_items integer;
begin
  select daily_goal into v_goal from public.profiles where user_id = p_user_id;
  select count(*) into v_visited from public.visits v join public.spots s on s.spot_id = v.spot_id
   where v.user_id = p_user_id and s.tier in ('large', 'medium');
  select count(*) into v_draws from public.gacha_draws where user_id = p_user_id;
  select count(*) into v_items from public.inventory where user_id = p_user_id;
  select count(*) into v_goal_days from public.step_records
   where user_id = p_user_id and step_date between v_today - 6 and v_today and steps >= v_goal;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'titleId', t.title_id,
      'name', t.name,
      'condition', t.condition_text,
      'unlocked', case t.unlock_kind
        when 'always' then true
        when 'gacha_draws' then v_draws >= t.unlock_threshold
        when 'goal_days_last7' then v_goal_days >= t.unlock_threshold
        when 'visited_spots' then v_visited >= t.unlock_threshold
        when 'owned_item_kinds' then v_items >= t.unlock_threshold
        else false end
    ) order by t.sort_order)
    from public.titles t
  ), '[]'::jsonb);
end;
$$;

-- -----------------------------------------------------------------------------
-- 6. 権限
-- -----------------------------------------------------------------------------

revoke all on function public.check_in(text, double precision, double precision, double precision, text, text, boolean) from public, anon, authenticated;
grant execute on function public.check_in(text, double precision, double precision, double precision, text, text, boolean) to authenticated;
revoke all on function public.check_in_small_spot(text, double precision, double precision, double precision, boolean) from public, anon, authenticated;
grant execute on function public.check_in_small_spot(text, double precision, double precision, double precision, boolean) to authenticated;
revoke all on function public.get_small_spot_status() from public, anon, authenticated;
grant execute on function public.get_small_spot_status() to authenticated;
revoke all on function public.get_spots_in_bbox(double precision, double precision, double precision, double precision, text[], integer) from public, anon, authenticated;
grant execute on function public.get_spots_in_bbox(double precision, double precision, double precision, double precision, text[], integer) to anon, authenticated;
revoke all on function public.get_spot_statuses(text[]) from public, anon, authenticated;
grant execute on function public.get_spot_statuses(text[]) to authenticated;
revoke all on function public.get_zukan_summary() from public, anon, authenticated;
grant execute on function public.get_zukan_summary() to authenticated;
-- スポットマスタと報酬の設定は読むだけ（追加・変更・削除は SQL Editor か service_role から）
revoke insert, update, delete, truncate on table public.spots, public.spot_reward_rules from anon, authenticated;
revoke all on all functions in schema private from public, anon, authenticated;
