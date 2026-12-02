-- =============================================================================
-- 006_spot_tiers.sql の動作確認。001〜006 を実行したあとに SQL Editor で実行する（最後に ROLLBACK）
-- 008 を実行すると報酬の規則が変わるため、このテストは通らなくなる。008 のあとは tests/008_spot_system_v2_test.sql を使う
-- 失敗すると「NG: …」で止まる。最後まで通れば成功
-- =============================================================================

begin;

create schema ewq_test6;
create table ewq_test6.vals (name text primary key, val text);
grant usage on schema ewq_test6 to authenticated;
grant select on ewq_test6.vals to authenticated;
create function ewq_test6.ok(p_cond boolean, p_label text) returns text language plpgsql as $$
begin
  if p_cond is distinct from true then raise exception 'NG: %', p_label; end if;
  raise notice 'OK: %', p_label;
  return 'OK: ' || p_label;
end;
$$;
create function ewq_test6.id(p_name text) returns uuid language sql as $$ select val::uuid from ewq_test6.vals where name = p_name; $$;
create function ewq_test6.as_user(p_name text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', ewq_test6.id(p_name), 'role', 'authenticated')::text, true);
  select null::void;
$$;
create function ewq_test6.balance(p_name text) returns integer language sql as $$
  select balance from public.coin_balances where user_id = ewq_test6.id(p_name);
$$;
grant execute on all functions in schema ewq_test6 to authenticated;

insert into ewq_test6.vals values ('walker', gen_random_uuid()::text), ('demo', gen_random_uuid()::text);
insert into auth.users (id, aud, role, email) select val::uuid, 'authenticated', 'authenticated', name || '@ewq6.example' from ewq_test6.vals;
update public.profiles set is_demo = true where user_id = ewq_test6.id('demo');
-- テスト用の小スポット（お店）
insert into public.small_spots (osm_id, name, category, latitude, longitude)
select 'node/' || n, 'テストのお店' || n, 'お店', 33.8400, 132.7700
  from (select unnest(array[1001, 1002, 3000, 4000, 5000]) union all select generate_series(2002, 2010)) as x(n)
on conflict (osm_id) do update set latitude = excluded.latitude, longitude = excluded.longitude;

-- スポットの大きさ
select ewq_test6.ok((select count(*) from public.spots where tier = 'large') = 5, '大スポットは 5 か所');
select ewq_test6.ok((select count(*) from public.spots where tier = 'medium' and reward_item_id is null) = 8, '中スポットは 8 か所で、限定アイテムは無い');

-- 大スポット：はじめて 100 コイン＋限定アイテム、同じ日の 2 回目は 0
select ewq_test6.as_user('walker');
set local role authenticated;
select ewq_test6.ok((select (r ->> 'rewardCoins')::integer = 100 and r ->> 'tier' = 'large' and (r ->> 'firstVisit')::boolean
                       and r ->> 'rewardItemId' = 'head_castle_kabuto' and (r -> 'balance' ->> 'balance')::integer = 100
                       from (select public.check_in('matsuyama_castle', 33.8456, 132.7656, 10) as r) t),
                    '大スポットのはじめての訪問：限定アイテムと 100 コイン');
select ewq_test6.ok((public.check_in('matsuyama_castle', 33.8456, 132.7656, 10) ->> 'rewardCoins')::integer = 0,
                    '同じ日の 2 回目はコインなし');
reset role;
select ewq_test6.ok(ewq_test6.balance('walker') = 100, '残高は 100');

-- 次の日（今日の記録を消して再現）は 20 コイン
delete from public.spot_rewards where user_id = ewq_test6.id('walker') and spot_id = 'matsuyama_castle';
select ewq_test6.as_user('walker');
set local role authenticated;
select ewq_test6.ok((public.check_in('matsuyama_castle', 33.8456, 132.7656, 10) ->> 'rewardCoins')::integer = 20,
                    '2 回目からの日は 20 コイン');

-- 中スポット：はじめて 50 コイン、限定アイテムは無し
select ewq_test6.ok((select (r ->> 'rewardCoins')::integer = 50 and r ->> 'tier' = 'medium' and r -> 'rewardItemId' = 'null'::jsonb
                       from (select public.check_in('bansuisou', 33.84247, 132.7682, 10) as r) t),
                    '中スポットのはじめての訪問：50 コイン、限定アイテムなし');
select ewq_test6.ok(public.check_in('ishiteji', 33.8456, 132.7656, 10) ->> 'status' = 'too_far', '中スポットも離れているとチェックインできない');

-- 小スポット
select ewq_test6.ok((select (r ->> 'rewardCoins')::integer = 5 and (r ->> 'todayCount')::integer = 1
                       from (select public.check_in_small_spot('node/1001', 33.8401, 132.7701, 10) as r) t),
                    '小スポット：5 コイン');
select ewq_test6.ok((select (r ->> 'alreadyToday')::boolean and (r ->> 'rewardCoins')::integer = 0
                       from (select public.check_in_small_spot('node/1001', 33.8400, 132.7700, 10) as r) t),
                    '同じお店は 1 日 1 回');
select ewq_test6.ok(public.check_in_small_spot('node/1002', 33.8420, 132.7700, 10) ->> 'status' = 'too_far',
                    'お店から離れているとチェックインできない（約 220m）');
select ewq_test6.ok(public.check_in_small_spot('node/1002', 33.8400, 132.7700, 500) ->> 'status' = 'low_accuracy',
                    '誤差が大きいと判定しない');
reset role;

-- 1 日 10 か所まで
select ewq_test6.as_user('walker');
set local role authenticated;
do $$
begin
  for i in 2..10 loop
    perform public.check_in_small_spot('node/' || (2000 + i), 33.8400, 132.7700, 10);
  end loop;
end $$;
select ewq_test6.ok((public.get_small_spot_status() ->> 'todayCount')::integer = 10, '今日の小スポットは 10 か所');
select ewq_test6.ok(public.check_in_small_spot('node/3000', 33.8400, 132.7700, 10) ->> 'status' = 'limit_reached',
                    '11 か所目は上限');
reset role;
-- 100（大）＋20（2 日目）＋50（中）＋5×10（小）
select ewq_test6.ok(ewq_test6.balance('walker') = 220, '残高は 220');
select ewq_test6.ok((select count(*) from public.coin_transactions where user_id = ewq_test6.id('walker') and reason = 'spot_reward') = 13,
                    'コインの記録は spot_reward');
select ewq_test6.ok(not exists (select 1 from information_schema.columns
                                 where table_schema = 'public' and table_name = 'spot_rewards' and column_name in ('latitude', 'longitude')),
                    'spot_rewards に座標の列は無い');

-- 入力の確認と、デモ
select ewq_test6.as_user('walker');
set local role authenticated;
do $$
begin
  perform public.check_in_small_spot('node/999999', 33.84, 132.77, 10);
  raise exception 'NG: 登録されていないお店でチェックインできた';
exception when others then
  if sqlerrm not like 'not_found%' then raise; end if;
end $$;
do $$
begin
  perform public.check_in_small_spot('bad id', 33.84, 132.77, 10);
  raise exception 'NG: 不正なお店の ID を受け付けた';
exception when others then
  if sqlerrm not like 'not_found%' then raise; end if;
end $$;
do $$
begin
  perform public.check_in_small_spot('node/4000', 0, 0, 0, true);
  raise exception 'NG: ふつうのアカウントがデモのチェックインをした';
exception when others then
  if sqlerrm not like 'demo_unavailable%' then raise; end if;
end $$;
reset role;
select ewq_test6.as_user('demo');
set local role authenticated;
select ewq_test6.ok((select (r ->> 'rewardCoins')::integer = 5 from (select public.check_in_small_spot('node/5000', 0, 0, 0, true) as r) t),
                    'デモ用アカウントは、お店にいなくても試せる');
reset role;
select ewq_test6.ok((select not verified from public.spot_rewards where user_id = ewq_test6.id('demo') and osm_id = 'node/5000'),
                    'デモの小スポットは現地確認なしとして記録');

-- 他人の記録は見えない
select ewq_test6.as_user('demo');
set local role authenticated;
select ewq_test6.ok((select count(*) from public.spot_rewards where user_id = ewq_test6.id('walker')) = 0, '他人のスポットの報酬は見えない');
reset role;

-- データ削除で消える
select ewq_test6.as_user('walker');
set local role authenticated;
select public.delete_my_data();
select ewq_test6.ok((select count(*) from public.spot_rewards) = 0, 'データ削除でスポットの報酬も消える');
reset role;

rollback;
