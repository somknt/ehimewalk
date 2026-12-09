-- =============================================================================
-- 017_admin_tools.sql の動作確認。001〜017 を実行したあとに SQL Editor で実行する（最後に ROLLBACK）
-- 失敗すると「NG: …」で止まる。最後まで通れば成功。本番ではなく、ステージング用のプロジェクトで実行すること
-- =============================================================================
begin;
create schema ewq_test17;
create table ewq_test17.vals (name text primary key, val text);
grant usage on schema ewq_test17 to authenticated;
grant select on ewq_test17.vals to authenticated;
create function ewq_test17.ok(p_cond boolean, p_label text) returns text language plpgsql as $$
begin
  if p_cond is distinct from true then raise exception 'NG: %', p_label; end if;
  raise notice 'OK: %', p_label;
  return 'OK: ' || p_label;
end;
$$;
create function ewq_test17.raises(p_sql text, p_code text, p_label text) returns text language plpgsql as $$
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
create function ewq_test17.id(p_name text) returns uuid language sql as $$ select val::uuid from ewq_test17.vals where name = p_name; $$;
create function ewq_test17.as_user(p_name text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', ewq_test17.id(p_name), 'role', 'authenticated')::text, true);
  select null::void;
$$;
create function ewq_test17.code(p_name text) returns text language sql as $$ select val from ewq_test17.vals where name = p_name || '_code'; $$;
grant execute on all functions in schema ewq_test17 to authenticated;

insert into ewq_test17.vals values ('user', gen_random_uuid()::text), ('admin', gen_random_uuid()::text);
insert into auth.users (id, aud, role, email) select val::uuid, 'authenticated', 'authenticated', name || '@ewq17.example' from ewq_test17.vals;

-- ---- 「デモ」の名前でも、デモ用アカウントにならない ----
select ewq_test17.as_user('user');
set local role authenticated;
select public.complete_onboarding('デモ', 'みかん', '{"hairStyle":"short","hairColor":"brown","skinTone":"light","eyeColor":"brown"}', 'top_adventure_tee', 'bottom_denim');
select ewq_test17.ok((public.get_session() -> 'profile' ->> 'isDemo')::boolean = false
                     and (public.get_session() -> 'profile' ->> 'isAdmin')::boolean = false, '「デモ」で始めても、ふつうのアカウント');
select ewq_test17.raises('select public.demo_add_coins(500)', 'demo_unavailable', 'ふつうのアカウントはコインを足せない');
select ewq_test17.raises('select public.demo_add_steps(1000)', 'demo_unavailable', 'ふつうのアカウントは歩数を足せない');
select ewq_test17.raises($$select public.check_in('matsuyama_castle', 0, 0, 0, 'list', null, true)$$, 'demo_unavailable',
                         'ふつうのアカウントは、現地にいるものとしてのチェックインができない');
select ewq_test17.raises('select public.admin_get_dashboard()', 'demo_unavailable', 'ふつうのアカウントは集計を見られない');
select ewq_test17.raises($$select public.admin_find_user('ABCD-2345')$$, 'demo_unavailable', 'ふつうのアカウントは利用者を調べられない');
select ewq_test17.raises($$select public.admin_grant('ABCD-2345')$$, 'permission denied%', 'ブラウザからは管理者にできない');
reset role;

-- ---- 管理者（SQL Editor で admin_grant） ----
select ewq_test17.as_user('admin');
set local role authenticated;
select public.complete_onboarding('かんりしゃ', 'みかん', '{"hairStyle":"short","hairColor":"brown","skinTone":"light","eyeColor":"brown"}', 'top_adventure_tee', 'bottom_denim');
reset role;
-- いまは user が ABCD-2345 の持ち主（あとで管理者が受け取る）
select private.assign_demo_account(ewq_test17.id('user'));
insert into ewq_test17.vals select v.name || '_code', p.friend_code from ewq_test17.vals v join public.profiles p on p.user_id = v.val::uuid where v.name in ('user', 'admin');
select public.admin_grant(ewq_test17.code('admin'));
select ewq_test17.ok((select is_admin and is_demo from public.profiles where user_id = ewq_test17.id('admin')), '管理者は is_admin と is_demo');
select ewq_test17.as_user('admin');
set local role authenticated;
select ewq_test17.ok((public.get_session() -> 'profile' ->> 'isAdmin')::boolean, '画面に isAdmin が届く');
select ewq_test17.ok((public.demo_add_coins(500) ->> 'balance')::integer = 500, '管理者はコインを足せる');
select ewq_test17.ok((public.demo_add_steps(10000) ->> 'todaySteps')::integer = 10000, '管理者は歩数を足せる');
select ewq_test17.ok((public.check_in('matsuyama_castle', 0, 0, 0, 'list', null, true) ->> 'status') = 'success', '管理者は現地にいるものとしてチェックインできる');
select ewq_test17.ok((select (d -> 'users' ->> 'total')::int >= 2 and jsonb_array_length(d -> 'daily') = 14
                        and (d -> 'checkIns' ->> 'today')::int = 0 from (select public.admin_get_dashboard()) t(d)),
                     '集計が読める（14 日分。管理者のチェックインは数えない）');
select ewq_test17.ok((select (u ->> 'found')::boolean and u -> 'profile' ->> 'username' = 'デモ'
                        from (select public.admin_find_user(ewq_test17.code('user'))) t(u)), 'フレンドIDで利用者を調べられる');
select ewq_test17.ok((public.admin_find_user('ZZZZ-9999') ->> 'found')::boolean = false, 'ないIDは found: false');
select ewq_test17.ok((public.admin_take_presenter_code() -> 'profile' ->> 'friendCode') = 'ABCD2345', '管理者は ABCD-2345 を自分にできる');
reset role;
select ewq_test17.ok((select not is_demo and friend_code <> 'ABCD2345' from public.profiles where user_id = ewq_test17.id('user')),
                     '前の持ち主は新しいIDになり、ふつうのアカウントに戻る');
-- ABCD-2345 を受け取ったので、フレンドIDは ABCD-2345
select public.admin_grant('ABCD-2345', false);
select ewq_test17.ok((select not is_admin and is_demo from public.profiles where user_id = ewq_test17.id('admin')),
                     '管理者をやめても、ABCD-2345 の持ち主はデモ用（自動でフレンドになる）のまま');
select ewq_test17.as_user('admin');
set local role authenticated;
select ewq_test17.raises('select public.demo_add_coins(500)', 'demo_unavailable', '管理者をやめたら操作できない');
reset role;
rollback;
