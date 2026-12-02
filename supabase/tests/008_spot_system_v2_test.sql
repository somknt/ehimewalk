-- =============================================================================
-- 008_spot_system_v2.sql の動作確認。001〜008 を実行したあと（009・010 の前でも後でもよい）に SQL Editor で実行する
-- 011 を実行すると報酬の規則が変わるため、このテストは通らなくなる。011 のあとは tests/011_spot_rewards_v3_test.sql を使う
-- 最後に ROLLBACK するので、データは残らない。失敗すると「NG: …」で止まる。最後まで通れば成功
-- 本番ではなく、ステージング用のプロジェクトで実行すること
-- =============================================================================

begin;

create schema ewq_test8;
create table ewq_test8.vals (name text primary key, val text);
grant usage on schema ewq_test8 to authenticated, anon;
grant select on ewq_test8.vals to authenticated;
create function ewq_test8.ok(p_cond boolean, p_label text) returns text language plpgsql as $$
begin
  if p_cond is distinct from true then raise exception 'NG: %', p_label; end if;
  raise notice 'OK: %', p_label;
  return 'OK: ' || p_label;
end;
$$;
create function ewq_test8.id(p_name text) returns uuid language sql as $$ select val::uuid from ewq_test8.vals where name = p_name; $$;
create function ewq_test8.as_user(p_name text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', ewq_test8.id(p_name), 'role', 'authenticated')::text, true);
  select null::void;
$$;
create function ewq_test8.balance(p_name text) returns integer language sql as $$
  select balance from public.coin_balances where user_id = ewq_test8.id(p_name);
$$;
grant execute on all functions in schema ewq_test8 to authenticated, anon;

insert into ewq_test8.vals values ('walker', gen_random_uuid()::text), ('other', gen_random_uuid()::text);
insert into auth.users (id, aud, role, email) select val::uuid, 'authenticated', 'authenticated', name || '@ewq8.example' from ewq_test8.vals;

-- テスト用のスポット（大・中・小）と限定アイテム。松山市の海の上の、ほかのスポットがない場所に置く
insert into public.items (item_id, name, slot, rarity, acquisition, sort_order)
values ('head_ewq8_large', 'テスト大の帽子', 'head', 'SR', 'spot', 9001), ('top_ewq8_medium', 'テスト中の服', 'top', 'R', 'spot', 9002);
insert into public.spots (spot_id, name, prefecture_code, municipality_code, municipality, region, latitude, longitude,
                          checkin_radius_m, kind, tags, reward_item_id, tier, category, source, is_active) values
  ('ewq8_large', 'テスト大', '38', '38201', '松山市', '中予', 33.9000, 132.6000, 150, 'landmark', '{}', 'head_ewq8_large', 'large', 'landmark', 'manual', true),
  ('ewq8_medium', 'テスト中', '38', '38201', '松山市', '中予', 33.9100, 132.6000, 100, 'culture', '{}', 'top_ewq8_medium', 'medium', 'museum', 'manual', true),
  ('ewq8_closed', 'テスト休館', '38', '38201', '松山市', '中予', 33.9200, 132.6000, 100, 'culture', '{}', null, 'medium', 'museum', 'manual', false);
insert into public.spots (spot_id, name, prefecture_code, municipality_code, municipality, region, latitude, longitude,
                          checkin_radius_m, kind, tags, reward_item_id, tier, category, source, source_id, is_active)
select 'osm_node_' || (980000 + n), 'テスト小' || n, '38', '38201', '松山市', '中予', 33.9300, 132.6000 + n * 0.001, 50,
       'shop', '{}', null, 'small', 'convenience', 'osm', 'node/' || (980000 + n), true
  from generate_series(1, 12) n;
-- まだ取り込んでいない 006 のお店
insert into public.small_spots (osm_id, name, category, latitude, longitude) values ('node/990001', 'テスト旧お店', 'お店', 33.9400, 132.6000)
on conflict (osm_id) do update set latitude = excluded.latitude, longitude = excluded.longitude;

-- ---- 設定 ----
select ewq_test8.ok((select coin_reward = 10 and reward_interval = 'daily' and default_radius_m = 50 from public.spot_reward_rules where tier = 'small'), '設定：小 10 コイン・1 日 1 回・半径 50m');
select ewq_test8.ok((select coin_reward = 30 and reward_interval = 'weekly' from public.spot_reward_rules where tier = 'medium'), '設定：中 30 コイン・1 週間に 1 回');
select ewq_test8.ok((select coin_reward = 100 and reward_interval = 'once' from public.spot_reward_rules where tier = 'large'), '設定：大 100 コイン・初回だけ');
do $$
begin
  insert into public.spots (spot_id, name, prefecture_code, municipality_code, municipality, latitude, longitude, checkin_radius_m, kind, reward_item_id, tier)
  values ('ewq8_bad', 'だめ', '38', '38201', '松山市', 33.9, 132.6, 50, 'shop', 'head_ewq8_large', 'small');
  raise exception 'NG: 小スポットに限定アイテムを付けられた';
exception when check_violation then null;
end $$;

-- ---- 大スポット ----
select ewq_test8.as_user('walker');
set local role authenticated;
select ewq_test8.ok((select (r ->> 'rewardCoins')::integer = 100 and (r ->> 'firstVisit')::boolean and r ->> 'rewardItemId' = 'head_ewq8_large'
                       and r ->> 'rewardInterval' = 'once' and r -> 'nextRewardAt' = 'null'::jsonb
                       from (select public.check_in('ewq8_large', 33.9001, 132.6000, 10) as r) t), '大：はじめて 100 コイン＋限定アイテム');
select ewq_test8.ok((select (r ->> 'rewardCoins')::integer = 0 and (r ->> 'alreadyClaimed')::boolean and r -> 'rewardItemId' = 'null'::jsonb
                       from (select public.check_in('ewq8_large', 33.9001, 132.6000, 10) as r) t), '大：2 回目はコインもアイテムもなし');
reset role;
-- 記録を消しても、初回だけのスポットは 2 回目にコインを出さない（visits が残っているため）
delete from public.spot_rewards where user_id = ewq_test8.id('walker') and spot_id = 'ewq8_large';
select ewq_test8.as_user('walker');
set local role authenticated;
select ewq_test8.ok((public.check_in('ewq8_large', 33.9001, 132.6000, 10) ->> 'rewardCoins')::integer = 0, '大：初回だけ（記録を消しても再びはもらえない）');

-- ---- 中スポット ----
select ewq_test8.ok((select (r ->> 'rewardCoins')::integer = 30 and r ->> 'rewardItemId' = 'top_ewq8_medium' and r ->> 'nextRewardAt' is not null
                       from (select public.check_in('ewq8_medium', 33.9101, 132.6000, 10) as r) t), '中：はじめて 30 コイン＋限定アイテム');
select ewq_test8.ok((public.check_in('ewq8_medium', 33.9101, 132.6000, 10) ->> 'rewardCoins')::integer = 0, '中：同じ週の 2 回目は 0');
reset role;
-- 先週の受け取りにする
update public.spot_rewards set reward_date = reward_date - 7, reward_period_key = 'W:old', reward_key = reward_key || ':old'
 where user_id = ewq_test8.id('walker') and spot_id = 'ewq8_medium';
update public.coin_transactions set ref_key = ref_key || ':old'
 where user_id = ewq_test8.id('walker') and ref_key like 'spot:ewq8_medium:%';
select ewq_test8.as_user('walker');
set local role authenticated;
select ewq_test8.ok((select (r ->> 'rewardCoins')::integer = 30 and r -> 'rewardItemId' = 'null'::jsonb and not (r ->> 'firstVisit')::boolean
                       from (select public.check_in('ewq8_medium', 33.9101, 132.6000, 10) as r) t), '中：次の週はまた 30 コイン（アイテムは初回だけ）');

-- ---- 距離・誤差・休館 ----
select ewq_test8.ok(public.check_in('ewq8_medium', 33.9200, 132.6000, 10) ->> 'status' = 'too_far', '範囲の外ではチェックインできない');
select ewq_test8.ok(public.check_in('ewq8_medium', 33.9101, 132.6000, 201) ->> 'status' = 'low_accuracy', 'GPS の誤差が 200m を超えると拒否');
select ewq_test8.ok(public.check_in('ewq8_medium', 33.9110, 132.6000, 200) ->> 'status' = 'success', '誤差 200m ちょうどは判定する（半径 100m＋誤差の上限 50m 以内）');
do $$
begin
  perform public.check_in('ewq8_closed', 33.9200, 132.6000, 10);
  raise exception 'NG: 休館中のスポットでチェックインできた';
exception when others then
  if sqlerrm not like 'not_found%' then raise; end if;
end $$;
do $$
begin
  perform public.check_in('ewq8_medium', 0, 0, 0, 'list', null, true);
  raise exception 'NG: ふつうのアカウントがデモのチェックインをした';
exception when others then
  if sqlerrm not like 'demo_unavailable%' then raise; end if;
end $$;

-- ---- 小スポット ----
select ewq_test8.ok((select (r ->> 'rewardCoins')::integer = 10 and r -> 'rewardItemId' = 'null'::jsonb and r -> 'visit' = 'null'::jsonb
                       and (r ->> 'todayCount')::integer = 1 and (r ->> 'dailyLimit')::integer = 10
                       from (select public.check_in('osm_node_980001', 33.9300, 132.6010, 10) as r) t), '小：10 コイン、限定アイテムも訪問の記録もない');
select ewq_test8.ok((public.check_in('osm_node_980001', 33.9300, 132.6010, 10) ->> 'rewardCoins')::integer = 0, '小：同じスポットは 1 日 1 回');
-- いまの画面の関数（取り込み済みのお店）
select ewq_test8.ok((select (r ->> 'alreadyToday')::boolean and (r ->> 'rewardCoins')::integer = 0
                       from (select public.check_in_small_spot('node/980001', 33.9300, 132.6010, 10) as r) t), '旧関数：取り込み済みのお店も同じ記録を見る');
select ewq_test8.ok((public.check_in_small_spot('node/980002', 33.9300, 132.6020, 10) ->> 'rewardCoins')::integer = 10, '旧関数：取り込み済みのお店は新しい規則（10 コイン）');
-- いまの画面の関数（まだ取り込んでいないお店）
select ewq_test8.ok((public.check_in_small_spot('node/990001', 33.9400, 132.6000, 10) ->> 'rewardCoins')::integer = 10, '旧関数：取り込み前のお店も 10 コイン');
select ewq_test8.ok((public.get_small_spot_status() ->> 'todayCount')::integer = 3, '今日の小スポットは 3 か所');
-- 1 日 10 か所まで
do $$
begin
  for i in 3..9 loop
    perform public.check_in('osm_node_' || (980000 + i), 33.9300, 132.6000 + i * 0.001, 10);
  end loop;
end $$;
select ewq_test8.ok((public.get_small_spot_status() ->> 'todayCount')::integer = 10, '今日の小スポットは 10 か所');
select ewq_test8.ok((select (r ->> 'limitReached')::boolean and (r ->> 'rewardCoins')::integer = 0
                       from (select public.check_in('osm_node_980010', 33.9300, 132.6100, 10) as r) t), '11 か所目は上限（コインなし）');
select ewq_test8.ok(public.check_in_small_spot('node/980011', 33.9300, 132.6110, 10) ->> 'status' = 'limit_reached', '旧関数でも 11 か所目は上限');
reset role;

-- 100（大）＋30＋30（中）＋10×10（小）
select ewq_test8.ok(ewq_test8.balance('walker') = 260, '残高は 260');
select ewq_test8.ok((select count(*) from public.coin_transactions where user_id = ewq_test8.id('walker') and reason = 'spot_reward') = 13, 'コインの記録は 13 件（spot_reward）');
select ewq_test8.ok((select count(*) from public.visits where user_id = ewq_test8.id('walker')) = 2, '訪問の記録は中・大の 2 件だけ');
do $$
begin
  insert into public.spot_rewards (user_id, reward_key, kind, reward_date, spot_id, coins, verified, reward_period_key)
  select ewq_test8.id('walker'), 'dup-test', 'small', private.jst_today(), 'osm_node_980001', 10, true, private.reward_period_key('daily', private.jst_today());
  raise exception 'NG: 同じ期間の報酬を 2 件入れられた';
exception when unique_violation then null;
end $$;

-- ---- 状況・図鑑・範囲の検索 ----
select ewq_test8.as_user('walker');
set local role authenticated;
select ewq_test8.ok((select bool_and(not (x ->> 'claimable')::boolean)
                       from jsonb_array_elements(public.get_spot_statuses(array['ewq8_large', 'ewq8_medium', 'osm_node_980001'])) x), '受け取り済みのスポットは「報酬獲得可能」ではない');
select ewq_test8.ok((select (x ->> 'mediumVisited')::integer >= 1 and (x ->> 'largeVisited')::integer >= 1 and (x ->> 'itemsOwned')::integer >= 2
                       from jsonb_array_elements(public.get_zukan_summary() -> 'municipalities') x where x ->> 'municipalityCode' = '38201'), '図鑑：松山市の中・大の訪問と限定アイテム');
select ewq_test8.ok((public.get_zukan_summary() -> 'small' ->> 'totalVisits')::integer = 10, '図鑑：小スポットは訪問件数として別に数える');
do $$
begin
  insert into public.spots (spot_id, name, prefecture_code, municipality_code, municipality, latitude, longitude, checkin_radius_m, kind, tier)
  values ('ewq8_by_user', 'だめ', '38', '38201', '松山市', 33.9, 132.6, 50, 'shop', 'small');
  raise exception 'NG: 一般の利用者がスポットを追加できた';
exception when insufficient_privilege then null;
end $$;
do $$
begin
  update public.spot_reward_rules set coin_reward = 1000;
  raise exception 'NG: 一般の利用者が報酬の設定を変えられた';
exception when insufficient_privilege then null;
end $$;
reset role;

set local role anon;
select ewq_test8.ok((select jsonb_array_length(r -> 'spots') = 2 + 12 and not (r ->> 'smallOmitted')::boolean
                       from (select public.get_spots_in_bbox(33.89, 132.59, 33.935, 132.62) as r) t), '範囲の検索：狭い範囲は小スポットも返す');
select ewq_test8.ok((select (r ->> 'smallOmitted')::boolean and not exists (select 1 from jsonb_array_elements(r -> 'spots') x where x ->> 2 = 'small')
                       from (select public.get_spots_in_bbox(33.5, 132.3, 34.0, 132.9) as r) t), '範囲の検索：広い範囲では小スポットを返さない');
select ewq_test8.ok((select (r ->> 'truncated')::boolean and jsonb_array_length(r -> 'spots') = 1
                       from (select public.get_spots_in_bbox(33.89, 132.59, 33.935, 132.62, null, 1) as r) t), '範囲の検索：件数の上限');
select ewq_test8.ok(not exists (select 1 from jsonb_array_elements(public.get_spots_in_bbox(33.91, 132.59, 33.93, 132.61) -> 'spots') x where x ->> 0 = 'ewq8_closed'),
                    '範囲の検索：休館中のスポットは返さない');
reset role;

-- 他人の記録は見えない
select ewq_test8.as_user('other');
set local role authenticated;
select ewq_test8.ok((select count(*) from public.spot_rewards where user_id = ewq_test8.id('walker')) = 0, '他人のスポットの報酬は見えない');
reset role;

rollback;
