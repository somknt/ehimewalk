-- =============================================================================
-- 015_mikan_points_per_100_steps.sql の動作確認。001〜015 を実行したあとに SQL Editor で実行する（最後に ROLLBACK）
-- 失敗すると「NG: …」で止まる。最後まで通れば成功。本番ではなく、ステージング用のプロジェクトで実行すること
-- =============================================================================
begin;
create schema ewq_test15;
create table ewq_test15.vals (name text primary key, val text);
grant usage on schema ewq_test15 to authenticated;
grant select on ewq_test15.vals to authenticated;
create function ewq_test15.ok(p_cond boolean, p_label text) returns text language plpgsql as $$
begin
  if p_cond is distinct from true then raise exception 'NG: %', p_label; end if;
  raise notice 'OK: %', p_label;
  return 'OK: ' || p_label;
end;
$$;
create function ewq_test15.id(p_name text) returns uuid language sql as $$ select val::uuid from ewq_test15.vals where name = p_name; $$;
create function ewq_test15.day(p_offset integer) returns text language sql as $$
  select to_char((now() at time zone 'Asia/Tokyo')::date + p_offset, 'YYYY-MM-DD');
$$;
create function ewq_test15.points() returns integer language sql as $$ select (public.get_point_balance() ->> 'mikanPoints')::integer; $$;
create function ewq_test15.sync(p_days jsonb) returns jsonb language sql as $$ select public.sync_steps('device_motion', p_days); $$;
create function ewq_test15.today(p_steps integer) returns integer language sql as $$
  select (ewq_test15.sync(jsonb_build_array(jsonb_build_object('date', ewq_test15.day(0), 'steps', p_steps))) ->> 'awardedPoints')::integer;
$$;
create function ewq_test15.as_user(p_name text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', ewq_test15.id(p_name), 'role', 'authenticated')::text, true);
  select null::void;
$$;
grant execute on all functions in schema ewq_test15 to authenticated;

insert into ewq_test15.vals values ('walker', gen_random_uuid()::text), ('regular', gen_random_uuid()::text);
insert into auth.users (id, aud, role, email) select val::uuid, 'authenticated', 'authenticated', name || '@ewq15.example' from ewq_test15.vals;
insert into public.items (item_id, name, slot, rarity, acquisition, sort_order) values ('top_ewq15_medium', 'テスト中', 'top', 'R', 'spot', 9301);
insert into public.spots (spot_id, name, prefecture_code, municipality_code, municipality, region, latitude, longitude,
                          checkin_radius_m, kind, tags, reward_item_id, tier, category, source, source_id, is_active) values
  ('ewq15_medium', 'テスト中', '38', '38201', '松山市', '中予', 33.9100, 132.6000, 100, 'culture', '{}', 'top_ewq15_medium', 'medium', 'museum', 'manual', null, true);

select ewq_test15.ok(private.steps_per_mikan_point() = 100, '100 歩 = 1 みかんポイント');
select ewq_test15.ok(private.exchange_price('N') = 20 and private.exchange_price('R') = 30 and private.exchange_price('SR') = 60
                     and private.exchange_price('SSR') = 100, '交換のポイント：N 20・R 30・SR 60・SSR 100');

-- ---- 100 歩 = 1 ----
select ewq_test15.as_user('walker');
set local role authenticated;
select ewq_test15.ok(ewq_test15.today(3192) = 31, '3,192 歩で 31 ポイント（端数は切り捨て）');
select ewq_test15.ok(ewq_test15.today(3192) = 0, '同じ歩数で同期し直しても増えない');
select ewq_test15.ok(ewq_test15.today(3300) = 2, '増えた歩数の分だけ付与する（3,300 歩で 33）');
select ewq_test15.ok((public.get_point_balance() ->> 'todayStepPoints')::integer = 33, '今日もらったポイントは 33');
-- ---- 登録した日より前は数えない ----
select ewq_test15.ok((select (r ->> 'syncedDays')::int = 0 and (r ->> 'skippedDays')::int = 1 and (r ->> 'awardedPoints')::int = 0
                        from (select ewq_test15.sync(jsonb_build_array(jsonb_build_object('date', ewq_test15.day(-1), 'steps', 8000)))) t(r)),
                     '登録した日より前の歩数は数えない');
select ewq_test15.ok(not exists (select 1 from public.step_records where step_date = ewq_test15.day(-1)::date), '登録した日より前の歩数は記録もしない');
-- ---- 交換（R は 30 ポイント） ----
reset role;
insert into public.visits (user_id, spot_id, visited_at, via, verified) values (ewq_test15.id('walker'), 'ewq15_medium', now(), 'list', true);
set local role authenticated;
select ewq_test15.ok((select (r ->> 'exchanged')::boolean and (r ->> 'cost')::int = 30 from (select public.exchange_spot_item('ewq15_medium')) t(r)),
                     '中（R）を 30 ポイントで交換できる');
select ewq_test15.ok(ewq_test15.points() = 3, '交換したぶんポイントが減る（33 - 30）');
reset role;

-- ---- アプリを 2 日続けて開かなかった日は数えない ----
-- 10 日前に登録し、5 日前にだけアプリを開いた人
update public.profiles set created_at = now() - interval '10 days' where user_id = ewq_test15.id('regular');
insert into public.activity_days (user_id, active_date) values (ewq_test15.id('regular'), ewq_test15.day(-5)::date);
select ewq_test15.as_user('regular');
set local role authenticated;
select ewq_test15.ok((select (r ->> 'syncedDays')::int = 3 and (r ->> 'skippedDays')::int = 3 and (r ->> 'awardedPoints')::int = 10 + 20 + 50
                        from (select ewq_test15.sync(jsonb_build_array(
                                jsonb_build_object('date', ewq_test15.day(-5), 'steps', 1000),
                                jsonb_build_object('date', ewq_test15.day(-4), 'steps', 2000),
                                jsonb_build_object('date', ewq_test15.day(-3), 'steps', 3000),
                                jsonb_build_object('date', ewq_test15.day(-2), 'steps', 4000),
                                jsonb_build_object('date', ewq_test15.day(-1), 'steps', 4500),
                                jsonb_build_object('date', ewq_test15.day(0), 'steps', 5000)))) t(r)),
                     '開いた日（5 日前）と次の日（4 日前）と今日だけ数え、3 日前〜昨日は数えない');
select ewq_test15.ok((select count(*) = 3 from public.step_records), '数えた 3 日だけ記録する');
reset role;
rollback;
