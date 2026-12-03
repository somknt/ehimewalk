-- =============================================================================
-- EhimeWalk：006 大・中・小スポットとコインの報酬
-- 005 のあとに実行する。2 回実行しても壊れない
--
-- しくみ
-- - 大スポット（愛媛を代表する観光地 5 か所）：はじめての訪問で限定アイテム＋100 コイン、2 回目から 1 日 1 回 20 コイン
-- - 中スポット（それなりに大きく知られた場所 8 か所）：はじめて 50 コイン、2 回目から 1 日 1 回 10 コイン（限定アイテムは無し）
-- - 小スポット（愛媛県内のコンビニやお店。OpenStreetMap から作った small_spots。中身は 007）：
--   同じお店は 1 日 1 回 5 コイン、1 日 10 か所まで。お店の場所はサーバーのデータで判定する
-- - 現在地は判定にだけ使い、保存しない（小スポットはお店の ID と名前だけを記録する）
-- - 008 を実行したあとは、実行し直さない（チェックインの関数が 006 の古い規則に戻るため、下で止める）
-- =============================================================================

-- 008 以降を実行済みなら、ここで止める（このあとの文は実行されない）
do $$
begin
  if to_regclass('public.spot_reward_rules') is not null then
    raise exception '006 は、008 以降を実行したあとは実行し直せません'
      using hint = 'チェックインの関数が古い規則に戻るためです。関数を作り直したいときは、008 以降で最後に実行したもの（011 など）を実行し直してください。';
  end if;
end;
$$;

-- コインの理由に「スポットの報酬」を足す（この値は、このファイルの中では関数の本文でだけ使う）
alter type public.point_reason add value if not exists 'spot_reward';

-- ---- スポットの大きさと報酬 ----

alter table public.spots add column if not exists tier text not null default 'large';
alter table public.spots add column if not exists first_coins integer not null default 100;
alter table public.spots add column if not exists repeat_coins integer not null default 20;
alter table public.spots alter column reward_item_id drop not null;
do $$
begin
  alter table public.spots add constraint spots_tier_check check (tier in ('large', 'medium'));
exception when duplicate_object then null;
end $$;
do $$
begin
  alter table public.spots add constraint spots_coins_check check (first_coins between 0 and 1000 and repeat_coins between 0 and 1000);
exception when duplicate_object then null;
end $$;
-- 大スポットには限定アイテムがある
do $$
begin
  alter table public.spots add constraint spots_large_item_check check (tier <> 'large' or reward_item_id is not null);
exception when duplicate_object then null;
end $$;

update public.spots set tier = 'large', first_coins = 100, repeat_coins = 20
 where spot_id in ('matsuyama_castle', 'dogo_onsen_honkan', 'imabari_castle', 'shimonada_station', 'uwajima_castle');

-- 中スポット（frontend/src/data/spots.ts と同じ。説明・情報源はフロントエンドに置く）
insert into public.spots (spot_id, name, prefecture_code, municipality_code, municipality, latitude, longitude,
                          checkin_radius_m, kind, tags, reward_item_id, sort_order, tier, first_coins, repeat_coins) values
  ('bansuisou', '萬翠荘', '38', '38201', '松山市', 33.84247, 132.7682, 80, 'culture', array['歴史', '文化', '建築'], null, 101, 'medium', 50, 10),
  ('ishiteji', '石手寺', '38', '38201', '松山市', 33.84677, 132.79639, 100, 'culture', array['歴史', '寺', '文化'], null, 102, 'medium', 50, 10),
  ('shiki_museum', '松山市立子規記念博物館', '38', '38201', '松山市', 33.8497, 132.78705, 80, 'culture', array['文化', '歴史', '文学'], null, 103, 'medium', 50, 10),
  ('ozu_castle', '大洲城', '38', '38207', '大洲市', 33.50955, 132.54113, 120, 'landmark', array['歴史', '城'], null, 104, 'medium', 50, 10),
  ('uchikoza', '内子座', '38', '38422', '内子町', 33.55144, 132.65017, 80, 'culture', array['歴史', '文化'], null, 105, 'medium', 50, 10),
  ('itoyama_park', '糸山公園（来島海峡展望館）', '38', '38202', '今治市', 34.11442, 132.97632, 150, 'landmark', array['絶景', '海', '自然'], null, 106, 'medium', 50, 10),
  ('maintopia_besshi', 'マイントピア別子（端出場エリア）', '38', '38205', '新居浜市', 33.9005, 133.30935, 150, 'culture', array['歴史', '産業遺産', '自然'], null, 107, 'medium', 50, 10),
  ('tobeyaki_kaikan', '砥部焼伝統産業会館', '38', '38402', '砥部町', 33.73909, 132.79193, 80, 'culture', array['文化', '特産品'], null, 108, 'medium', 50, 10)
on conflict (spot_id) do update set
  name = excluded.name, prefecture_code = excluded.prefecture_code, municipality_code = excluded.municipality_code,
  municipality = excluded.municipality, latitude = excluded.latitude, longitude = excluded.longitude,
  checkin_radius_m = excluded.checkin_radius_m, kind = excluded.kind, tags = excluded.tags,
  reward_item_id = excluded.reward_item_id, sort_order = excluded.sort_order,
  tier = excluded.tier, first_coins = excluded.first_coins, repeat_coins = excluded.repeat_coins;

-- ---- 受け取ったスポットの報酬（1 日 1 回の確認に使う。座標は持たない） ----

create table if not exists public.spot_rewards (
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  -- spot:<spot_id>:<日付> / small:<osm_id>:<日付>
  reward_key text not null,
  kind text not null check (kind in ('spot', 'small')),
  reward_date date not null,
  spot_id text references public.spots (spot_id),
  osm_id text check (osm_id is null or osm_id ~ '^(node|way)/[0-9]{1,12}$'),
  place_name text check (place_name is null or char_length(place_name) <= 60),
  coins integer not null check (coins between 0 and 1000),
  -- GPS で現地確認できたか（デモは false）
  verified boolean not null,
  created_at timestamptz not null default now(),
  primary key (user_id, reward_key)
);
create index if not exists spot_rewards_day_idx on public.spot_rewards (user_id, reward_date, kind);

alter table public.spot_rewards enable row level security;
drop policy if exists spot_rewards_own on public.spot_rewards;
create policy spot_rewards_own on public.spot_rewards for select to authenticated using (user_id = (select auth.uid()));
revoke all on table public.spot_rewards from anon, authenticated;
grant select on table public.spot_rewards to authenticated;

-- ---- 小スポット（愛媛県内のお店）。中身は 007_small_spots_data.sql（OpenStreetMap から作る） ----

create table if not exists public.small_spots (
  osm_id text primary key check (osm_id ~ '^(node|way)/[0-9]{1,12}$'),
  name text not null check (char_length(name) between 1 and 60),
  category text not null,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180)
);
alter table public.small_spots enable row level security;
drop policy if exists small_spots_read on public.small_spots;
create policy small_spots_read on public.small_spots for select to anon, authenticated using (true);
revoke all on table public.small_spots from anon, authenticated;
grant select on table public.small_spots to anon, authenticated;

-- ---- 共通の処理 ----

create or replace function private.small_spot_daily_limit()
returns integer language sql immutable set search_path = '' as $$
  select 10;
$$;

create or replace function private.small_spot_coins()
returns integer language sql immutable set search_path = '' as $$
  select 5;
$$;

-- 2 点間の距離（m、ハバーサイン式・地球の半径 6,371,000 m）
create or replace function private.distance_m(p_lat1 double precision, p_lng1 double precision, p_lat2 double precision, p_lng2 double precision)
returns integer language sql immutable set search_path = '' as $$
  select round(2 * 6371000 * asin(least(1, sqrt(
    power(sin(radians(p_lat2 - p_lat1) / 2), 2)
    + cos(radians(p_lat1)) * cos(radians(p_lat2)) * power(sin(radians(p_lng2 - p_lng1) / 2), 2)))))::integer;
$$;

create or replace function private.valid_lat_lng(p_lat double precision, p_lng double precision)
returns boolean language sql immutable set search_path = '' as $$
  select p_lat is not null and p_lng is not null and p_lat <> 'NaN'::float8 and p_lng <> 'NaN'::float8
     and p_lat between -90 and 90 and p_lng between -180 and 180;
$$;

-- 自分のデータをすべて消して初期状態に戻す（003 の内容に、スポットの報酬の削除を足す）
create or replace function private.reset_user_data(p_user_id uuid)
returns void language plpgsql volatile set search_path = '' as $$
begin
  delete from public.character_equipment where user_id = p_user_id;
  delete from public.inventory where user_id = p_user_id;
  delete from public.coin_transactions where user_id = p_user_id;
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
  update public.coin_balances set balance = 0, updated_at = pg_catalog.now() where user_id = p_user_id;
  -- フレンドID（friend_code）は変えない
  update public.profiles
     set username = 'ぼうけんしゃ', selected_region = '38', ehime_ranking_opt_in = true, title_id = 'mikan_novice',
         daily_goal = 6000, onboarded = false, reduce_gacha_effects = false, updated_at = pg_catalog.now()
   where user_id = p_user_id;
  perform private.init_user_data(p_user_id);
end;
$$;

-- ---- 大・中スポットのチェックイン（001 の check_in を置き換える。引数は同じ） ----

create or replace function public.check_in(
  p_spot_id text, p_latitude double precision, p_longitude double precision, p_accuracy_m double precision,
  p_via text default 'list', p_quest_id text default null, p_demo_location boolean default false
)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_uid();
  s public.spots;
  v_lat double precision;
  v_lng double precision;
  v_acc double precision;
  v_distance integer;
  v_allowed integer;
  v_existing public.visits;
  v_quest_id uuid;
  v_via public.visit_via := 'list';
  v_visit public.visits;
  v_demo boolean := coalesce(p_demo_location, false);
  v_key text;
  v_coins integer := 0;
begin
  select * into s from public.spots where spot_id = p_spot_id;
  if not found then perform private.fail('not_found', 'スポットが見つかりません。'); end if;

  if v_demo then
    -- デモ用チェックイン（現地確認なし）はデモ用アカウントだけ
    perform private.require_demo(v_uid);
    v_lat := s.latitude; v_lng := s.longitude; v_acc := 10;
  else
    v_lat := p_latitude; v_lng := p_longitude; v_acc := p_accuracy_m;
  end if;
  if not private.valid_lat_lng(v_lat, v_lng) then
    perform private.fail('invalid_input', '位置情報が正しくありません。');
  end if;
  if v_acc is null or v_acc = 'NaN'::float8 or v_acc > 200 then
    return jsonb_build_object('status', 'low_accuracy',
                              'accuracyM', case when v_acc is null or v_acc = 'NaN'::float8 or v_acc = 'Infinity'::float8 then null
                                                else round(v_acc::numeric) end);
  end if;

  v_distance := private.distance_m(s.latitude, s.longitude, v_lat, v_lng);
  v_allowed := s.checkin_radius_m + least(greatest(0, v_acc), 50)::integer;
  if v_distance > v_allowed then
    return jsonb_build_object('status', 'too_far', 'distanceM', v_distance, 'allowedM', v_allowed);
  end if;

  perform private.lock_user(v_uid);
  -- スポットのコインは 1 日 1 回（はじめての日は多め）
  v_key := 'spot:' || s.spot_id || ':' || private.date_key(private.jst_today());
  select * into v_existing from public.visits where user_id = v_uid and spot_id = s.spot_id;
  if found then
    insert into public.spot_rewards (user_id, reward_key, kind, reward_date, spot_id, coins, verified)
    values (v_uid, v_key, 'spot', private.jst_today(), s.spot_id, s.repeat_coins, not v_demo)
    on conflict (user_id, reward_key) do nothing;
    if found and s.repeat_coins > 0 then
      v_coins := s.repeat_coins;
      perform private.add_coins(v_uid, v_coins, 'spot_reward', v_key);
    end if;
    return jsonb_build_object('status', 'success', 'distanceM', v_distance, 'visit', private.visit_json(v_existing),
                              'rewardItemId', null, 'firstVisit', false, 'tier', s.tier, 'rewardCoins', v_coins,
                              'balance', private.balance_json(v_uid));
  end if;

  -- AI 経由と認めるのは、サーバーが本人に提案したクエスト（ai_quests）に、このスポットが含まれるときだけ
  if p_via = 'ai_quest' and p_quest_id ~ '^[0-9a-fA-F-]{36}$' then
    select quest_id into v_quest_id from public.ai_quests
     where quest_id = p_quest_id::uuid and user_id = v_uid and s.spot_id = any (spot_ids);
    if v_quest_id is not null then v_via := 'ai_quest'; end if;
  end if;

  insert into public.visits (user_id, spot_id, via, quest_id, verified)
  values (v_uid, s.spot_id, v_via, v_quest_id, not v_demo)
  returning * into v_visit;
  -- 限定アイテムは初回の訪問でだけ付与する（大スポットだけ）
  if s.reward_item_id is not null then
    insert into public.inventory (user_id, item_id, acquired_via) values (v_uid, s.reward_item_id, 'spot')
    on conflict (user_id, item_id) do nothing;
  end if;
  insert into public.spot_rewards (user_id, reward_key, kind, reward_date, spot_id, coins, verified)
  values (v_uid, v_key, 'spot', private.jst_today(), s.spot_id, s.first_coins, not v_demo)
  on conflict (user_id, reward_key) do nothing;
  if found and s.first_coins > 0 then
    v_coins := s.first_coins;
    perform private.add_coins(v_uid, v_coins, 'spot_reward', v_key);
  end if;
  return jsonb_build_object('status', 'success', 'distanceM', v_distance, 'visit', private.visit_json(v_visit),
                            'rewardItemId', s.reward_item_id, 'firstVisit', true, 'tier', s.tier, 'rewardCoins', v_coins,
                            'balance', private.balance_json(v_uid));
end;
$$;

-- ---- 小スポット（近くのお店） ----

-- SmallSpotStatus：今日チェックインしたお店・回数・上限
create or replace function public.get_small_spot_status()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_uid();
  v_ids text[];
begin
  select coalesce(array_agg(osm_id order by created_at), '{}') into v_ids
    from public.spot_rewards where user_id = v_uid and kind = 'small' and reward_date = private.jst_today();
  return jsonb_build_object('claimedToday', to_jsonb(v_ids), 'todayCount', cardinality(v_ids),
                            'dailyLimit', private.small_spot_daily_limit());
end;
$$;

-- SmallSpotCheckInResult。お店は small_spots に登録されているものだけ（場所はサーバーのデータで判定する）。
-- 現在地は判定にだけ使い、保存しない
drop function if exists public.check_in_small_spot(text, text, double precision, double precision, double precision, double precision, double precision, boolean);
create or replace function public.check_in_small_spot(
  p_osm_id text, p_latitude double precision, p_longitude double precision, p_accuracy_m double precision,
  p_demo_location boolean default false
)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_uid();
  v_demo boolean := coalesce(p_demo_location, false);
  sp public.small_spots;
  v_lat double precision;
  v_lng double precision;
  v_acc double precision;
  v_distance integer;
  v_allowed integer;
  v_today date := private.jst_today();
  v_key text;
  v_count integer;
begin
  select * into sp from public.small_spots where osm_id = p_osm_id;
  if not found then perform private.fail('not_found', 'このお店は小スポットに登録されていません。'); end if;
  if v_demo then
    -- デモ（お店にいなくても試せる）はデモ用アカウントだけ
    perform private.require_demo(v_uid);
    v_lat := sp.latitude; v_lng := sp.longitude; v_acc := 10;
  else
    v_lat := p_latitude; v_lng := p_longitude; v_acc := p_accuracy_m;
  end if;
  if not private.valid_lat_lng(v_lat, v_lng) then
    perform private.fail('invalid_input', '位置情報が正しくありません。');
  end if;
  if v_acc is null or v_acc = 'NaN'::float8 or v_acc > 200 then
    return jsonb_build_object('status', 'low_accuracy',
                              'accuracyM', case when v_acc is null or v_acc = 'NaN'::float8 or v_acc = 'Infinity'::float8 then null
                                                else round(v_acc::numeric) end);
  end if;
  -- お店は小さいので、半径 40m ＋ GPS の誤差（30m まで）
  v_distance := private.distance_m(sp.latitude, sp.longitude, v_lat, v_lng);
  v_allowed := 40 + least(greatest(0, v_acc), 30)::integer;
  if v_distance > v_allowed then
    return jsonb_build_object('status', 'too_far', 'distanceM', v_distance, 'allowedM', v_allowed);
  end if;

  perform private.lock_user(v_uid);
  v_key := 'small:' || sp.osm_id || ':' || private.date_key(v_today);
  select count(*) into v_count from public.spot_rewards where user_id = v_uid and kind = 'small' and reward_date = v_today;
  if exists (select 1 from public.spot_rewards where user_id = v_uid and reward_key = v_key) then
    return jsonb_build_object('status', 'success', 'distanceM', v_distance, 'rewardCoins', 0, 'alreadyToday', true,
                              'todayCount', v_count, 'dailyLimit', private.small_spot_daily_limit());
  end if;
  if v_count >= private.small_spot_daily_limit() then
    return jsonb_build_object('status', 'limit_reached', 'todayCount', v_count, 'dailyLimit', private.small_spot_daily_limit());
  end if;
  insert into public.spot_rewards (user_id, reward_key, kind, reward_date, osm_id, place_name, coins, verified)
  values (v_uid, v_key, 'small', v_today, sp.osm_id, sp.name, private.small_spot_coins(), not v_demo);
  perform private.add_coins(v_uid, private.small_spot_coins(), 'spot_reward', v_key);
  return jsonb_build_object('status', 'success', 'distanceM', v_distance, 'rewardCoins', private.small_spot_coins(),
                            'alreadyToday', false, 'todayCount', v_count + 1, 'dailyLimit', private.small_spot_daily_limit(),
                            'balance', private.balance_json(v_uid));
end;
$$;

-- ---- 権限 ----

revoke all on function public.get_small_spot_status() from public, anon, authenticated;
grant execute on function public.get_small_spot_status() to authenticated;
revoke all on function public.check_in_small_spot(text, double precision, double precision, double precision, boolean)
  from public, anon, authenticated;
grant execute on function public.check_in_small_spot(text, double precision, double precision, double precision, boolean)
  to authenticated;
revoke all on function public.check_in(text, double precision, double precision, double precision, text, text, boolean) from public, anon;
grant execute on function public.check_in(text, double precision, double precision, double precision, text, text, boolean) to authenticated;
revoke all on all functions in schema private from public, anon, authenticated;
