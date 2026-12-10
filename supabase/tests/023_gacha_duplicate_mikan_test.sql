-- =============================================================================
-- 023_gacha_duplicate_mikan.sql の動作確認。001〜023 を実行したあとに SQL Editor で実行する（最後に ROLLBACK）
-- 失敗すると「NG: …」で止まる。最後まで通れば成功。本番ではなく、ステージング用のプロジェクトで実行すること
-- =============================================================================
begin;
create schema ewq_test23;
create table ewq_test23.vals (name text primary key, val text);
grant usage on schema ewq_test23 to authenticated;
grant select on ewq_test23.vals to authenticated;
create function ewq_test23.ok(p_cond boolean, p_label text) returns text language plpgsql as $$
begin
  if p_cond is distinct from true then raise exception 'NG: %', p_label; end if;
  raise notice 'OK: %', p_label;
  return 'OK: ' || p_label;
end;
$$;
create function ewq_test23.id(p_name text) returns uuid language sql as $$ select val::uuid from ewq_test23.vals where name = p_name; $$;
create function ewq_test23.as_user(p_name text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', ewq_test23.id(p_name), 'role', 'authenticated')::text, true);
  select null::void;
$$;
grant execute on all functions in schema ewq_test23 to authenticated;
create table ewq_test23.results (n integer, r jsonb);
grant insert, select on ewq_test23.results to authenticated;

-- ---- 設定の値 ----
select ewq_test23.ok(
  (select jsonb_object_agg(rarity, duplicate_mikan_points) from public.gacha_rates) = '{"N": 2, "R": 5, "SR": 15, "SSR": 50}'::jsonb,
  '重複のみかんポイントは N 2・R 5・SR 15・SSR 50');
-- SSR のコインは 024 で 100 に変えるので、ここでは N・R・SR だけ確かめる
select ewq_test23.ok(
  (select jsonb_object_agg(rarity, duplicate_coins) from public.gacha_rates where rarity <> 'SSR') = '{"N": 5, "R": 15, "SR": 30}'::jsonb,
  'コインの変換は変えない（N 5・R 15・SR 30）');

insert into ewq_test23.vals values ('fresh', gen_random_uuid()::text), ('full', gen_random_uuid()::text);
insert into auth.users (id, aud, role, email) select val::uuid, 'authenticated', 'authenticated', name || '@ewq23.example' from ewq_test23.vals;

-- ---- はじめて出たアイテム：みかんポイントは付かない ----
select ewq_test23.as_user('fresh');
set local role authenticated;
select public.complete_onboarding('はじめ', 'はじめ',
         '{"gender":"boy","hairStyle":"short","hairColor":"brown","skinTone":"light","eyeColor":"brown"}',
         'top_adventure_tee', 'bottom_denim');
reset role;
update public.coin_balances set balance = 50, mikan_points = 0 where user_id = ewq_test23.id('fresh');
select ewq_test23.as_user('fresh');
set local role authenticated;
insert into ewq_test23.results select 0, public.draw_gacha();
reset role;
select ewq_test23.ok((select (r ->> 'isDuplicate')::boolean = false and (r ->> 'mikanRefund')::integer = 0 from ewq_test23.results where n = 0),
                     'はじめて出たアイテムは mikanRefund = 0');
select ewq_test23.ok((select mikan_points = 0 from public.coin_balances where user_id = ewq_test23.id('fresh')), 'みかんポイントは増えない');

-- ---- ガチャのアイテムを全部持っている：毎回重複 ----
select ewq_test23.as_user('full');
set local role authenticated;
select public.complete_onboarding('ぜんぶ', 'ぜんぶ',
         '{"gender":"boy","hairStyle":"short","hairColor":"brown","skinTone":"light","eyeColor":"brown"}',
         'top_adventure_tee', 'bottom_denim');
reset role;
insert into public.inventory (user_id, item_id, acquired_via)
  select ewq_test23.id('full'), item_id, 'gacha' from public.items where acquisition = 'gacha'
  on conflict do nothing;
update public.coin_balances set balance = 5000, mikan_points = 10 where user_id = ewq_test23.id('full');
select ewq_test23.as_user('full');
set local role authenticated;
do $$
begin
  for i in 1..40 loop
    insert into ewq_test23.results select i, public.draw_gacha();
  end loop;
end $$;
reset role;

select ewq_test23.ok((select bool_and((r ->> 'isDuplicate')::boolean) from ewq_test23.results where n > 0), '40 回とも重複');
select ewq_test23.ok(
  (select bool_and((r ->> 'mikanRefund')::integer = g.duplicate_mikan_points and (r ->> 'refund')::integer = g.duplicate_coins)
     from ewq_test23.results x join public.gacha_rates g on g.rarity::text = x.r ->> 'rarity' where n > 0),
  'レア度ごとに、決めたコインとみかんポイントを返す');
select ewq_test23.ok(
  (select mikan_points from public.coin_balances where user_id = ewq_test23.id('full'))
    = 10 + (select sum((r ->> 'mikanRefund')::integer) from ewq_test23.results where n > 0),
  'みかんポイントの残高が、返した mikanRefund の合計だけ増える');
select ewq_test23.ok(
  (select balance from public.coin_balances where user_id = ewq_test23.id('full'))
    = 5000 - 50 * 40 + (select sum((r ->> 'refund')::integer) from ewq_test23.results where n > 0),
  'コインは、引いた分を引いて、変換の分を足した額');
select ewq_test23.ok(
  (select count(*) from public.mikan_point_transactions where user_id = ewq_test23.id('full') and reason = 'gacha_duplicate') = 40,
  'みかんポイントの記録が 40 件（reason = gacha_duplicate）');
select ewq_test23.ok(
  (select count(*) = 40 and bool_and(mikan_refund > 0) from public.gacha_draws where user_id = ewq_test23.id('full')),
  'ガチャの記録にも、付けたみかんポイント（mikan_refund）が残る');
rollback;
