-- =============================================================================
-- 024_ur_duplicate_100.sql の動作確認。001〜024 を実行したあとに SQL Editor で実行する（最後に ROLLBACK）
-- 失敗すると「NG: …」で止まる。最後まで通れば成功。本番ではなく、ステージング用のプロジェクトで実行すること
-- =============================================================================
begin;
create schema ewq_test24;
create table ewq_test24.vals (name text primary key, val text);
create function ewq_test24.ok(p_cond boolean, p_label text) returns text language plpgsql as $$
begin
  if p_cond is distinct from true then raise exception 'NG: %', p_label; end if;
  raise notice 'OK: %', p_label;
  return 'OK: ' || p_label;
end;
$$;
create function ewq_test24.id(p_name text) returns uuid language sql as $$ select val::uuid from ewq_test24.vals where name = p_name; $$;
grant usage on schema ewq_test24 to authenticated;
grant select on ewq_test24.vals to authenticated;
grant execute on all functions in schema ewq_test24 to authenticated;
create table ewq_test24.results (n integer, r jsonb);
grant usage on schema ewq_test24 to authenticated;
grant insert, select on ewq_test24.results to authenticated;

select ewq_test24.ok(
  (select jsonb_object_agg(rarity, duplicate_coins) from public.gacha_rates) = '{"N": 5, "R": 15, "SR": 30, "SSR": 100}'::jsonb,
  '重複のコインは N 5・R 15・SR 30・SSR 100');
select ewq_test24.ok(
  (select jsonb_object_agg(rarity, duplicate_mikan_points) from public.gacha_rates) = '{"N": 2, "R": 5, "SR": 15, "SSR": 50}'::jsonb,
  '重複のみかんポイントは変えない（N 2・R 5・SR 15・SSR 50）');
-- 上限は 100
do $$
begin
  begin
    update public.gacha_rates set duplicate_coins = 101 where rarity = 'SSR';
    raise exception 'NG: 101 コインが入ってしまった';
  exception when check_violation then null;
  end;
end $$;
select ewq_test24.ok(true, '変換コインは 100 まで（101 は入らない）');

-- ---- ウルトラレアだけが出るようにして、重複させる ----
update public.gacha_rates set probability = case rarity when 'SSR' then 1 else 0 end;
insert into ewq_test24.vals values ('ur', gen_random_uuid()::text);
insert into auth.users (id, aud, role, email) select val::uuid, 'authenticated', 'authenticated', name || '@ewq24.example' from ewq_test24.vals;
select set_config('request.jwt.claims', json_build_object('sub', ewq_test24.id('ur'), 'role', 'authenticated')::text, true);
set local role authenticated;
select public.complete_onboarding('ゆーあーる', 'ゆーあーる',
         '{"gender":"boy","hairStyle":"short","hairColor":"brown","skinTone":"light","eyeColor":"brown"}',
         'top_adventure_tee', 'bottom_denim');
reset role;
insert into public.inventory (user_id, item_id, acquired_via)
  select ewq_test24.id('ur'), item_id, 'gacha' from public.items where acquisition = 'gacha' and rarity = 'SSR'
  on conflict do nothing;
update public.coin_balances set balance = 50, mikan_points = 0 where user_id = ewq_test24.id('ur');
set local role authenticated;
insert into ewq_test24.results select 1, public.draw_gacha();
reset role;
select ewq_test24.ok(
  (select (r ->> 'rarity') = 'SSR' and (r ->> 'isDuplicate')::boolean and (r ->> 'refund')::integer = 100 and (r ->> 'mikanRefund')::integer = 50
     from ewq_test24.results),
  'ウルトラレアの重複で、100 コインと 50 みかんポイント');
select ewq_test24.ok(
  (select balance = 100 and mikan_points = 50 from public.coin_balances where user_id = ewq_test24.id('ur')),
  '残高：50 − 50 ＋ 100 = 100 コイン、みかんポイント 50');
rollback;
