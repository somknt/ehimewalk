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
create function ewq_test15.today() returns text language sql as $$ select val from ewq_test15.vals where name = 'today'; $$;
create function ewq_test15.points() returns integer language sql as $$ select (public.get_point_balance() ->> 'mikanPoints')::integer; $$;
create function ewq_test15.sync(p_steps integer) returns integer language sql as $$
  select (public.sync_steps('device_motion', jsonb_build_array(jsonb_build_object('date', ewq_test15.today(), 'steps', p_steps))) ->> 'awardedPoints')::integer;
$$;
grant execute on all functions in schema ewq_test15 to authenticated;

insert into ewq_test15.vals values ('walker', gen_random_uuid()::text);
insert into auth.users (id, aud, role, email) select val::uuid, 'authenticated', 'authenticated', 'walker@ewq15.example' from ewq_test15.vals;
insert into ewq_test15.vals values ('today', private.date_key(private.jst_today()));
insert into public.items (item_id, name, slot, rarity, acquisition, sort_order) values ('top_ewq15_medium', 'テスト中', 'top', 'R', 'spot', 9301);
insert into public.spots (spot_id, name, prefecture_code, municipality_code, municipality, region, latitude, longitude,
                          checkin_radius_m, kind, tags, reward_item_id, tier, category, source, source_id, is_active) values
  ('ewq15_medium', 'テスト中', '38', '38201', '松山市', '中予', 33.9100, 132.6000, 100, 'culture', '{}', 'top_ewq15_medium', 'medium', 'museum', 'manual', null, true);

select ewq_test15.ok(private.steps_per_mikan_point() = 100, '100 歩 = 1 みかんポイント');
select set_config('request.jwt.claims', json_build_object('sub', ewq_test15.id('walker'), 'role', 'authenticated')::text, true);
set local role authenticated;
select ewq_test15.ok(ewq_test15.sync(3192) = 31, '3,192 歩で 31 ポイント（端数は切り捨て）');
select ewq_test15.ok(ewq_test15.sync(3192) = 0, '同じ歩数で同期し直しても増えない');
select ewq_test15.ok(ewq_test15.sync(3300) = 2, '増えた歩数の分だけ付与する（3,300 歩で 33）');
select ewq_test15.ok((public.get_point_balance() ->> 'todayStepPoints')::integer = 33, '今日もらったポイントは 33');
reset role;

-- 交換の足りないときの文言（約 ○ 歩）
insert into public.visits (user_id, spot_id, visited_at, via, verified) values (ewq_test15.id('walker'), 'ewq15_medium', now(), 'list', true);
set local role authenticated;
do $$
begin
  perform public.exchange_spot_item('ewq15_medium');
  raise exception 'NG: ポイントが足りないのに交換できた';
exception when others then
  if sqlerrm like 'NG:%' then raise; end if;
  if sqlerrm <> 'insufficient_points' then raise exception 'NG: 想定外のエラー %', sqlerrm; end if;
end;
$$;
select ewq_test15.ok(ewq_test15.points() = 33, 'ポイントが足りないときは減らない');
reset role;
rollback;
