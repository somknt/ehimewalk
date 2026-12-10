-- =============================================================================
-- 021_food_slot.sql・022_ehime_gacha_items.sql の動作確認。001〜022 を実行したあとに SQL Editor で実行する（最後に ROLLBACK）
-- 失敗すると「NG: …」で止まる。最後まで通れば成功。本番ではなく、ステージング用のプロジェクトで実行すること
-- =============================================================================
begin;
create schema ewq_test22;
create table ewq_test22.vals (name text primary key, val text);
grant usage on schema ewq_test22 to authenticated;
grant select on ewq_test22.vals to authenticated;
create function ewq_test22.ok(p_cond boolean, p_label text) returns text language plpgsql as $$
begin
  if p_cond is distinct from true then raise exception 'NG: %', p_label; end if;
  raise notice 'OK: %', p_label;
  return 'OK: ' || p_label;
end;
$$;
create function ewq_test22.raises(p_sql text, p_code text, p_label text) returns text language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    if sqlerrm like p_code then raise notice 'OK: %', p_label; return 'OK: ' || p_label; end if;
    raise exception 'NG: % (%)', p_label, sqlerrm;
  end;
  raise exception 'NG: % (エラーにならなかった)', p_label;
end;
$$;
create function ewq_test22.id(p_name text) returns uuid language sql as $$ select val::uuid from ewq_test22.vals where name = p_name; $$;
create function ewq_test22.as_user(p_name text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', ewq_test22.id(p_name), 'role', 'authenticated')::text, true);
  select null::void;
$$;
grant execute on all functions in schema ewq_test22 to authenticated;

-- ---- アイテムの数 ----
select ewq_test22.ok((select count(*) from public.items where acquisition = 'gacha') = 43, 'ガチャのアイテムは 43 種（もとの 15 種＋愛媛の 28 種）');
select ewq_test22.ok((select count(*) from public.items where slot = 'food') = 8, '食べ物は 8 種');
select ewq_test22.ok((select count(*) from public.items where acquisition = 'gacha' and rarity = 'SSR') = 5, 'ウルトラレアは 5 種');
select ewq_test22.ok(
  (select bool_and(exists (select 1 from public.items i where i.acquisition = 'gacha' and i.rarity = r.rarity)) from public.gacha_rates r),
  'どのレア度にもガチャのアイテムがある');
select ewq_test22.ok((select sum(probability) from public.gacha_rates) between 0.9999 and 1.0001, '確率の合計は 1 のまま');

-- ---- 食べ物を右手に装備する ----
insert into ewq_test22.vals values ('eater', gen_random_uuid()::text);
insert into auth.users (id, aud, role, email) select val::uuid, 'authenticated', 'authenticated', name || '@ewq22.example' from ewq_test22.vals;
select ewq_test22.as_user('eater');
set local role authenticated;
select public.complete_onboarding('たべる', 'たべる',
         '{"gender":"boy","hairStyle":"short","hairColor":"brown","skinTone":"light","eyeColor":"brown"}',
         'top_adventure_tee', 'bottom_denim');
select ewq_test22.raises($$select public.equip_item('food', 'food_mikan')$$, 'item_not_owned', '持っていない食べ物は装備できない');
reset role;
insert into public.inventory (user_id, item_id, acquired_via) values (ewq_test22.id('eater'), 'food_mikan', 'gacha');
update public.coin_balances set balance = 5000 where user_id = ewq_test22.id('eater');
select ewq_test22.as_user('eater');
set local role authenticated;
select ewq_test22.ok((public.equip_item('food', 'food_mikan') -> 'equipped' ->> 'food') = 'food_mikan', '食べ物を装備できる（equipped.food）');
select ewq_test22.raises($$select public.equip_item('top', 'food_mikan')$$, 'invalid_slot', '食べ物は上の服には装備できない');
select ewq_test22.ok((public.equip_item('food', null) -> 'equipped' ->> 'food') is null, '食べ物を外せる');

-- ---- ガチャを引ける（新しいアイテムも出る） ----
do $$
begin
  for i in 1..60 loop
    perform public.draw_gacha();
  end loop;
end $$;
reset role;
select ewq_test22.ok((select count(*) from public.gacha_draws where user_id = ewq_test22.id('eater')) = 60, 'ガチャを 60 回引ける');
select ewq_test22.ok(
  (select bool_and(i.acquisition = 'gacha') from public.gacha_draws d join public.items i using (item_id) where d.user_id = ewq_test22.id('eater')),
  'ガチャで出るのはガチャのアイテムだけ');
rollback;
