-- =============================================================================
-- 019_character_gender.sql の動作確認。001〜019 を実行したあとに SQL Editor で実行する（最後に ROLLBACK）
-- 失敗すると「NG: …」で止まる。最後まで通れば成功。本番ではなく、ステージング用のプロジェクトで実行すること
-- =============================================================================
begin;
create schema ewq_test19;
create table ewq_test19.vals (name text primary key, val text);
grant usage on schema ewq_test19 to authenticated;
grant select on ewq_test19.vals to authenticated;
create function ewq_test19.ok(p_cond boolean, p_label text) returns text language plpgsql as $$
begin
  if p_cond is distinct from true then raise exception 'NG: %', p_label; end if;
  raise notice 'OK: %', p_label;
  return 'OK: ' || p_label;
end;
$$;
create function ewq_test19.raises(p_sql text, p_code text, p_label text) returns text language plpgsql as $$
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
create function ewq_test19.id(p_name text) returns uuid language sql as $$ select val::uuid from ewq_test19.vals where name = p_name; $$;
create function ewq_test19.as_user(p_name text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', ewq_test19.id(p_name), 'role', 'authenticated')::text, true);
  select null::void;
$$;
grant execute on all functions in schema ewq_test19 to authenticated;

insert into ewq_test19.vals values ('girl', gen_random_uuid()::text), ('old', gen_random_uuid()::text), ('bad', gen_random_uuid()::text);
insert into auth.users (id, aud, role, email) select val::uuid, 'authenticated', 'authenticated', name || '@ewq19.example' from ewq_test19.vals;

-- ---- 女の子で作る ----
select ewq_test19.as_user('girl');
set local role authenticated;
select ewq_test19.ok((public.complete_onboarding('みかん', 'みかん',
                        '{"gender":"girl","hairStyle":"long","hairColor":"brown","skinTone":"light","eyeColor":"brown"}',
                        'top_adventure_tee', 'bottom_denim') -> 'character' -> 'appearance' ->> 'gender') = 'girl',
                     '女の子で作ると、gender は girl');
select ewq_test19.ok((public.update_character('{"appearance":{"gender":"boy"}}') -> 'appearance' ->> 'gender') = 'boy', 'マイページで男の子に変えられる');
select ewq_test19.ok((public.update_character('{"appearance":{"hairColor":"pink"}}') -> 'appearance' ->> 'gender') = 'boy', '性別を送らない変更では、性別は変わらない');
select ewq_test19.raises($$select public.update_character('{"appearance":{"gender":"cat"}}')$$, 'invalid_input', '選べない性別はエラー');
reset role;

-- ---- 性別を送らない古い画面からは、男の子 ----
select ewq_test19.as_user('old');
set local role authenticated;
select ewq_test19.ok((public.complete_onboarding('むかし', 'むかし',
                        '{"hairStyle":"short","hairColor":"brown","skinTone":"light","eyeColor":"brown"}',
                        'top_adventure_tee', 'bottom_denim') -> 'character' -> 'appearance' ->> 'gender') = 'boy',
                     '性別がなければ男の子');
reset role;

-- ---- 選べない性別では作れない ----
select ewq_test19.as_user('bad');
set local role authenticated;
select ewq_test19.raises($$select public.complete_onboarding('だめ', 'だめ',
                           '{"gender":"x","hairStyle":"short","hairColor":"brown","skinTone":"light","eyeColor":"brown"}',
                           'top_adventure_tee', 'bottom_denim')$$, 'invalid_input', '選べない性別では作れない');
reset role;
select ewq_test19.ok((select count(*) = 0 from public.characters where gender not in ('boy', 'girl')), '性別は boy か girl だけ');
rollback;
