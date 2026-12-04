-- =============================================================================
-- 011_spot_rewards_v3.sql の動作確認。001〜011 を実行したあとに SQL Editor で実行する（最後に ROLLBACK）
-- 012 を実行したあとは、チェックインで限定アイテムが付かないため、このテストは通らない。012 のあとは tests/012_mikan_points_test.sql を使う
-- 失敗すると「NG: …」で止まる。最後まで通れば成功。本番ではなく、ステージング用のプロジェクトで実行すること
-- 時間の経過は、受け取りの記録（spot_rewards.created_at・reward_date）を過去にずらして再現する
-- =============================================================================

begin;

create schema ewq_test11;
create table ewq_test11.vals (name text primary key, val text);
grant usage on schema ewq_test11 to authenticated, anon;
grant select on ewq_test11.vals to authenticated;
create function ewq_test11.ok(p_cond boolean, p_label text) returns text language plpgsql as $$
begin
  if p_cond is distinct from true then raise exception 'NG: %', p_label; end if;
  raise notice 'OK: %', p_label;
  return 'OK: ' || p_label;
end;
$$;
create function ewq_test11.id(p_name text) returns uuid language sql as $$ select val::uuid from ewq_test11.vals where name = p_name; $$;
create function ewq_test11.as_user(p_name text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', ewq_test11.id(p_name), 'role', 'authenticated')::text, true);
  select null::void;
$$;
create function ewq_test11.balance(p_name text) returns integer language sql as $$
  select balance from public.coin_balances where user_id = ewq_test11.id(p_name);
$$;
-- そのスポットの受け取りの記録を p_hours 時間・p_days 日だけ過去にずらす（台帳の参照キーも変えて、次の記録と重ならないようにする）
create function ewq_test11.shift(p_name text, p_spot text, p_hours integer, p_days integer) returns void language sql as $$
  update public.coin_transactions t set ref_key = t.ref_key || ':old' || pg_catalog.gen_random_uuid()
    from public.spot_rewards r
   where r.user_id = ewq_test11.id(p_name) and r.spot_id = p_spot and t.user_id = r.user_id and t.ref_key = r.reward_key;
  update public.spot_rewards
     set created_at = created_at - pg_catalog.make_interval(hours => p_hours, days => p_days),
         reward_date = reward_date - p_days,
         reward_key = reward_key || ':old' || pg_catalog.gen_random_uuid(),
         reward_period_key = reward_period_key || ':old' || pg_catalog.gen_random_uuid()
   where user_id = ewq_test11.id(p_name) and spot_id = p_spot;
$$;
grant execute on all functions in schema ewq_test11 to authenticated, anon;

insert into ewq_test11.vals values ('walker', gen_random_uuid()::text), ('veteran', gen_random_uuid()::text);
insert into auth.users (id, aud, role, email) select val::uuid, 'authenticated', 'authenticated', name || '@ewq11.example' from ewq_test11.vals;

insert into public.items (item_id, name, slot, rarity, acquisition, sort_order)
values ('head_ewq11_large', 'テスト大', 'head', 'SR', 'spot', 9101), ('top_ewq11_medium', 'テスト中', 'top', 'R', 'spot', 9102);
insert into public.spots (spot_id, name, prefecture_code, municipality_code, municipality, region, latitude, longitude,
                          checkin_radius_m, kind, tags, reward_item_id, tier, category, source, source_id, is_active) values
  ('ewq11_large', 'テスト大', '38', '38201', '松山市', '中予', 33.9000, 132.6000, 150, 'landmark', '{}', 'head_ewq11_large', 'large', 'landmark', 'manual', null, true),
  ('ewq11_medium', 'テスト中', '38', '38201', '松山市', '中予', 33.9100, 132.6000, 100, 'culture', '{}', 'top_ewq11_medium', 'medium', 'museum', 'manual', null, true),
  ('ewq11_small', 'テスト小', '38', '38201', '松山市', '中予', 33.9300, 132.6000, 50, 'shop', '{}', null, 'small', 'convenience', 'osm', 'node/970001', true);

-- ---- 設定 ----
select ewq_test11.ok((select first_coin_reward = 25 and coin_reward = 20 and repeat_min_hours = 10 and reward_interval = 'none' from public.spot_reward_rules where tier = 'small'), '小：初回 25・再獲得 20・10 時間あける');
select ewq_test11.ok((select first_coin_reward = 100 and coin_reward = 75 and repeat_min_hours = 72 and reward_interval = 'weekly' from public.spot_reward_rules where tier = 'medium'), '中：初回 100・再獲得 75・3 日あけて週 1 回');
select ewq_test11.ok((select first_coin_reward = 200 and coin_reward = 150 and repeat_min_hours is null and reward_interval = 'monthly' from public.spot_reward_rules where tier = 'large'), '大：初回 200・再獲得 150・月 1 回');

-- ---- 大 ----
select ewq_test11.as_user('walker');
set local role authenticated;
select ewq_test11.ok((select (r ->> 'rewardCoins')::int = 200 and (r ->> 'firstReward')::boolean and r ->> 'rewardItemId' = 'head_ewq11_large'
                        and r ->> 'nextRewardAt' is not null
                        from (select public.check_in('ewq11_large', 33.9001, 132.6, 10) as r) t), '大：はじめて 200 コイン＋限定アイテム');
select ewq_test11.ok((public.check_in('ewq11_large', 33.9001, 132.6, 10) ->> 'rewardCoins')::int = 0, '大：同じ月は 0');
reset role;
-- 先月の受け取りにする
select ewq_test11.shift('walker', 'ewq11_large', 0, 40);
select ewq_test11.as_user('walker');
set local role authenticated;
select ewq_test11.ok((select (r ->> 'rewardCoins')::int = 150 and not (r ->> 'firstReward')::boolean and r -> 'rewardItemId' = 'null'::jsonb
                        from (select public.check_in('ewq11_large', 33.9001, 132.6, 10) as r) t), '大：月が替わると 150 コイン（アイテムは初回だけ）');
select ewq_test11.ok((public.check_in('ewq11_large', 33.9001, 132.6, 10) ->> 'rewardCoins')::int = 0, '大：再獲得も月 1 回');

-- ---- 中 ----
select ewq_test11.ok((public.check_in('ewq11_medium', 33.9101, 132.6, 10) ->> 'rewardCoins')::int = 100, '中：はじめて 100 コイン');
reset role;
select ewq_test11.shift('walker', 'ewq11_medium', 48, 0);   -- 2 日前（同じ週かもしれないが、まず 3 日たっていない）
select ewq_test11.as_user('walker');
set local role authenticated;
select ewq_test11.ok((public.check_in('ewq11_medium', 33.9101, 132.6, 10) ->> 'rewardCoins')::int = 0, '中：3 日たっていなければ 0');
reset role;
select ewq_test11.shift('walker', 'ewq11_medium', 0, 8);    -- さらに 8 日前（3 日以上たち、前の週）
select ewq_test11.as_user('walker');
set local role authenticated;
select ewq_test11.ok((public.check_in('ewq11_medium', 33.9101, 132.6, 10) ->> 'rewardCoins')::int = 75, '中：3 日あけて新しい週なら 75 コイン');
select ewq_test11.ok((public.check_in('ewq11_medium', 33.9101, 132.6, 10) ->> 'rewardCoins')::int = 0, '中：再獲得は週 1 回');

-- ---- 小 ----
select ewq_test11.ok((select (r ->> 'rewardCoins')::int = 25 and r -> 'rewardItemId' = 'null'::jsonb and r -> 'visit' = 'null'::jsonb
                        from (select public.check_in('ewq11_small', 33.9300, 132.6, 10) as r) t), '小：はじめて 25 コイン、アイテムなし');
select ewq_test11.ok((public.check_in_small_spot('node/970001', 33.9300, 132.6, 10) ->> 'alreadyToday')::boolean, '小：10 時間たっていなければ受け取れない（旧関数）');
reset role;
select ewq_test11.shift('walker', 'ewq11_small', 9, 0);
select ewq_test11.as_user('walker');
set local role authenticated;
select ewq_test11.ok((public.check_in('ewq11_small', 33.9300, 132.6, 10) ->> 'rewardCoins')::int = 0, '小：9 時間では 0');
reset role;
select ewq_test11.shift('walker', 'ewq11_small', 2, 0);
select ewq_test11.as_user('walker');
set local role authenticated;
select ewq_test11.ok((public.check_in('ewq11_small', 33.9300, 132.6, 10) ->> 'rewardCoins')::int = 20, '小：10 時間あけると 20 コイン');
select ewq_test11.ok((select bool_and(not (x ->> 'claimable')::boolean)
                        from jsonb_array_elements(public.get_spot_statuses(array['ewq11_large', 'ewq11_medium', 'ewq11_small'])) x), '状況：受け取り済みは「報酬獲得可能」ではない');
reset role;

-- 200 + 150 + 100 + 75 + 25 + 20
select ewq_test11.ok(ewq_test11.balance('walker') = 570, '残高は 570');

-- ---- すでに訪れていた人に限定アイテム（011 を実行したときに配る。ここでは同じ SQL をもう一度流して確かめる） ----
insert into public.visits (user_id, spot_id, via, verified) values (ewq_test11.id('veteran'), 'ewq11_medium', 'list', true);
insert into public.inventory (user_id, item_id, acquired_via)
select v.user_id, s.reward_item_id, 'spot' from public.visits v join public.spots s on s.spot_id = v.spot_id
 where s.reward_item_id is not null and s.tier in ('large', 'medium')
on conflict (user_id, item_id) do nothing;
select ewq_test11.ok(exists (select 1 from public.inventory where user_id = ewq_test11.id('veteran') and item_id = 'top_ewq11_medium'), '訪問済みの人に限定アイテムが配られる');
select ewq_test11.as_user('veteran');
set local role authenticated;
select ewq_test11.ok((select (r ->> 'rewardCoins')::int = 75 and not (r ->> 'firstReward')::boolean
                        from (select public.check_in('ewq11_medium', 33.9101, 132.6, 10) as r) t), '訪問済みの人は、次から再獲得の額（75）');
reset role;

rollback;
