-- =============================================================================
-- 012_mikan_points.sql の動作確認。001〜012 を実行したあとに SQL Editor で実行する（最後に ROLLBACK）
-- 失敗すると「NG: …」で止まる。最後まで通れば成功。本番ではなく、ステージング用のプロジェクトで実行すること
-- =============================================================================

begin;

create schema ewq_test12;
create table ewq_test12.vals (name text primary key, val text);
grant usage on schema ewq_test12 to authenticated, anon;
grant select on ewq_test12.vals to authenticated;
create function ewq_test12.ok(p_cond boolean, p_label text) returns text language plpgsql as $$
begin
  if p_cond is distinct from true then raise exception 'NG: %', p_label; end if;
  raise notice 'OK: %', p_label;
  return 'OK: ' || p_label;
end;
$$;
create function ewq_test12.raises(p_sql text, p_code text, p_label text) returns text language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    if sqlerrm like p_code then
      raise notice 'OK: %', p_label;
      return 'OK: ' || p_label;
    end if;
    raise exception 'NG: % (%)', p_label, sqlerrm;
  end;
  raise exception 'NG: % (エラーにならなかった)', p_label;
end;
$$;
create function ewq_test12.id(p_name text) returns uuid language sql as $$ select val::uuid from ewq_test12.vals where name = p_name; $$;
create function ewq_test12.as_user(p_name text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', ewq_test12.id(p_name), 'role', 'authenticated')::text, true);
  select null::void;
$$;
create function ewq_test12.today() returns text language sql as $$ select val from ewq_test12.vals where name = 'today'; $$;
create function ewq_test12.points() returns integer language sql as $$ select (public.get_point_balance() ->> 'mikanPoints')::integer; $$;
create function ewq_test12.coins() returns integer language sql as $$ select (public.get_point_balance() ->> 'balance')::integer; $$;
create function ewq_test12.sync(p_steps integer) returns jsonb language sql as $$
  select public.sync_steps('device_motion', jsonb_build_array(jsonb_build_object('date', ewq_test12.today(), 'steps', p_steps)));
$$;
grant execute on all functions in schema ewq_test12 to authenticated, anon;

insert into ewq_test12.vals values ('walker', gen_random_uuid()::text);
insert into auth.users (id, aud, role, email) select val::uuid, 'authenticated', 'authenticated', name || '@ewq12.example' from ewq_test12.vals;
insert into ewq_test12.vals values ('today', private.date_key(private.jst_today()));

insert into public.items (item_id, name, slot, rarity, acquisition, sort_order)
values ('top_ewq12_medium', 'テスト中', 'top', 'R', 'spot', 9201), ('head_ewq12_large', 'テスト大', 'head', 'SSR', 'spot', 9202);
insert into public.spots (spot_id, name, prefecture_code, municipality_code, municipality, region, latitude, longitude,
                          checkin_radius_m, kind, tags, reward_item_id, tier, category, source, source_id, is_active) values
  ('ewq12_medium', 'テスト中', '38', '38201', '松山市', '中予', 33.9100, 132.6000, 100, 'culture', '{}', 'top_ewq12_medium', 'medium', 'museum', 'manual', null, true),
  ('ewq12_large', 'テスト大', '38', '38201', '松山市', '中予', 33.9200, 132.6000, 150, 'landmark', '{}', 'head_ewq12_large', 'large', 'landmark', 'manual', null, true),
  ('ewq12_small', 'テスト小', '38', '38201', '松山市', '中予', 33.9300, 132.6000, 50, 'shop', '{}', null, 'small', 'convenience', 'osm', 'node/970012', true);

select ewq_test12.ok(private.exchange_price('R') = 300 and private.exchange_price('SR') = 600 and private.exchange_price('SSR') = 1000,
                     '交換のポイント：R 300・SR 600・SSR 1,000');

select ewq_test12.as_user('walker');
set local role authenticated;

-- ---- 歩数 → みかんポイント ----
select ewq_test12.ok((ewq_test12.sync(2009) ->> 'awardedPoints')::integer = 200, '2,009 歩で 200 みかんポイント（10 歩 = 1）');
select ewq_test12.ok(ewq_test12.points() = 200 and ewq_test12.coins() = 0, '歩数ではコインは増えない');
select ewq_test12.ok((ewq_test12.sync(2009) ->> 'awardedPoints')::integer = 0, '同じ歩数で同期し直しても増えない');
select ewq_test12.ok((ewq_test12.sync(2500) ->> 'awardedPoints')::integer = 50, '増えた歩数の分だけ付与する');
select ewq_test12.ok((public.get_point_balance() ->> 'todayStepPoints')::integer = 250, '今日の歩数でもらったみかんポイントは 250');
select ewq_test12.ok((select count(*) = 2 and sum(amount) = 250 from public.mikan_point_transactions where reason = 'step_reward'),
                     '台帳に歩数の記録が残る（自分の分は読める）');

-- ---- チェックイン：限定アイテムは無料ではもらえない ----
select ewq_test12.raises($$select public.exchange_spot_item('ewq12_medium')$$, 'invalid_input', '訪れる前は交換できない');
select ewq_test12.ok((select (r ->> 'rewardCoins')::int = 100 and r -> 'rewardItemId' = 'null'::jsonb and (r ->> 'firstVisit')::boolean
                        from (select public.check_in('ewq12_medium', 33.9101, 132.6, 10) as r) t), '中：はじめて 100 コイン、アイテムは付かない');
select ewq_test12.ok(not exists (select 1 from public.inventory where item_id = 'top_ewq12_medium'), 'チェックインだけでは持ち物に入らない');

-- ---- 交換 ----
select ewq_test12.raises($$select public.exchange_spot_item('ewq12_medium')$$, 'insufficient_points', 'ポイントが足りないと交換できない（250 < 300）');
select ewq_test12.ok(ewq_test12.points() = 250 and not exists (select 1 from public.inventory where item_id = 'top_ewq12_medium'),
                     '足りないときはポイントもアイテムも変わらない');
select ewq_test12.ok((ewq_test12.sync(3000) ->> 'awardedPoints')::integer = 50, '歩いて 300 ポイントにする');
select ewq_test12.ok((select (r ->> 'exchanged')::boolean and (r ->> 'cost')::int = 300 and (r -> 'balance' ->> 'mikanPoints')::int = 0
                        from (select public.exchange_spot_item('ewq12_medium') as r) t), '中（R）を 300 ポイントで交換できる');
select ewq_test12.ok(exists (select 1 from public.inventory where item_id = 'top_ewq12_medium' and acquired_via = 'spot')
                     and exists (select 1 from public.mikan_point_transactions where reason = 'item_exchange' and ref_key = 'top_ewq12_medium' and amount = -300),
                     '交換したアイテムが持ち物に入り、台帳に残る');
select ewq_test12.ok((select not (r ->> 'exchanged')::boolean and (r ->> 'alreadyOwned')::boolean and (r ->> 'cost')::int = 0
                        from (select public.exchange_spot_item('ewq12_medium') as r) t),
                     '持っているアイテムは交換し直さない');
select ewq_test12.ok(ewq_test12.points() = 0, '持っているときはポイントは減らない');
select ewq_test12.raises($$select public.exchange_spot_item('ewq12_small')$$, 'not_found', '小スポットには交換できるアイテムがない');
select ewq_test12.raises($$select public.exchange_spot_item('nothing')$$, 'not_found', '存在しないスポット');

-- 大（SSR）は 1,000 ポイント
select ewq_test12.ok((public.check_in('ewq12_large', 33.9201, 132.6, 10) ->> 'rewardCoins')::int = 200, '大：はじめて 200 コイン');
select ewq_test12.ok((ewq_test12.sync(13000) ->> 'awardedPoints')::integer = 1000, '歩いて 1,000 ポイントにする');
select ewq_test12.ok((public.exchange_spot_item('ewq12_large') ->> 'cost')::int = 1000, '大（SSR）を 1,000 ポイントで交換できる');
select ewq_test12.ok(ewq_test12.points() = 0, '交換したぶんポイントが減る');

-- 直接は書き換えられない
select ewq_test12.raises('update public.coin_balances set mikan_points = 99999', 'permission denied%', 'みかんポイントを直接変更できない');
select ewq_test12.raises($$insert into public.mikan_point_transactions (user_id, amount, reason) values (auth.uid(), 100, 'demo_grant')$$,
                         'permission denied%', '台帳に直接書き込めない');

-- ---- データ削除 ----
select ewq_test12.ok((ewq_test12.sync(13500) ->> 'awardedPoints')::integer = 50, '削除の前にポイントを残す');
select public.delete_my_data();
select ewq_test12.ok(ewq_test12.points() = 0 and (select count(*) from public.mikan_point_transactions) = 0, 'データ削除でみかんポイントも消える');
reset role;

rollback;
