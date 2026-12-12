-- =============================================================================
-- 018_name_roles.sql（と 028）の動作確認。001〜028 を実行したあとに SQL Editor で実行する（最後に ROLLBACK）
-- 失敗すると「NG: …」で止まる。最後まで通れば成功。本番ではなく、ステージング用のプロジェクトで実行すること
-- テストの中で合言葉を作り直すが、最後の ROLLBACK で元に戻る
-- =============================================================================
begin;
create schema ewq_test18;
create table ewq_test18.vals (name text primary key, val text);
grant usage on schema ewq_test18 to authenticated;
grant select on ewq_test18.vals to authenticated;
create function ewq_test18.ok(p_cond boolean, p_label text) returns text language plpgsql as $$
begin
  if p_cond is distinct from true then raise exception 'NG: %', p_label; end if;
  raise notice 'OK: %', p_label;
  return 'OK: ' || p_label;
end;
$$;
create function ewq_test18.raises(p_sql text, p_code text, p_label text) returns text language plpgsql as $$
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
create function ewq_test18.id(p_name text) returns uuid language sql as $$ select val::uuid from ewq_test18.vals where name = p_name; $$;
create function ewq_test18.val(p_name text) returns text language sql as $$ select val from ewq_test18.vals where name = p_name; $$;
create function ewq_test18.as_user(p_name text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', ewq_test18.id(p_name), 'role', 'authenticated')::text, true);
  select null::void;
$$;
create function ewq_test18.onboard(p_username text, p_name text) returns jsonb language sql as $$
  select public.complete_onboarding(p_username, p_name, '{"hairStyle":"short","hairColor":"brown","skinTone":"light","eyeColor":"brown"}',
                                    'top_adventure_tee', 'bottom_denim');
$$;
create function ewq_test18.profile(p_name text) returns public.profiles language sql as $$
  select * from public.profiles where user_id = ewq_test18.id(p_name);
$$;
grant execute on all functions in schema ewq_test18 to authenticated;

insert into ewq_test18.vals values
  ('tester', gen_random_uuid()::text), ('half', gen_random_uuid()::text), ('admin', gen_random_uuid()::text),
  ('later', gen_random_uuid()::text), ('guess', gen_random_uuid()::text);
insert into auth.users (id, aud, role, email) select val::uuid, 'authenticated', 'authenticated', name || '@ewq18.example' from ewq_test18.vals;

-- ---- テスト用のアカウント（名前とユーザー名が demo / デモ） ----
select ewq_test18.as_user('tester');
set local role authenticated;
select ewq_test18.ok((ewq_test18.onboard('デモ', 'ＤＥＭＯ') -> 'profile' ->> 'isTester')::boolean, '名前とユーザー名が demo / デモならテスト用（全角でもよい）');
select ewq_test18.ok((public.demo_add_coins(500) ->> 'balance')::integer = 500, 'テスト用のアカウントはコインを足せる');
select ewq_test18.ok((public.demo_add_steps(1000) ->> 'todaySteps')::integer = 1000, 'テスト用のアカウントは歩数を足せる');
select ewq_test18.raises('select public.admin_get_dashboard()', 'demo_unavailable', 'テスト用のアカウントは集計を見られない');
select ewq_test18.raises($$select public.admin_find_user('ABCD-2345')$$, 'demo_unavailable', 'テスト用のアカウントは利用者を調べられない');
select ewq_test18.raises('select public.admin_take_presenter_code()', 'demo_unavailable', 'テスト用のアカウントは ABCD-2345 を動かせない');
reset role;
select ewq_test18.ok((select is_demo and not is_admin from ewq_test18.profile('tester')), 'テスト用はランキング・集計に入らない（is_demo）');
-- 028 から：名前かユーザー名がデモでなくなったら、ふつうのアカウントに戻る
select ewq_test18.as_user('tester');
set local role authenticated;
select ewq_test18.ok(not (public.update_profile('{"username":"みかん"}') -> 'profile' ->> 'isTester')::boolean,
                     'ユーザー名をデモでなくすと、ふつうのアカウント（028）');
select ewq_test18.raises('select public.demo_add_coins(500)', 'demo_unavailable', 'ふつうに戻ったらコインを足せない');
select ewq_test18.ok((public.update_profile('{"username":"デモ","characterName":"デモ"}') -> 'profile' ->> 'isTester')::boolean,
                     'もう一度、名前とユーザー名をデモにすると、テスト用');
select public.delete_my_data();
select ewq_test18.ok(not (public.get_session() -> 'profile' ->> 'isTester')::boolean, 'データを削除すると、テスト用をやめる（028）');
reset role;
select ewq_test18.ok((select not is_demo and not is_tester from ewq_test18.profile('tester')), '削除のあとは、ランキングに入るふつうのアカウント');
select ewq_test18.as_user('tester');
set local role authenticated;
select ewq_test18.ok((ewq_test18.onboard('デモ', 'デモ') -> 'profile' ->> 'isTester')::boolean, '削除のあと、デモで作り直せばまたテスト用');
reset role;

-- ---- 片方だけ demo はふつうのアカウント ----
select ewq_test18.as_user('half');
set local role authenticated;
select ewq_test18.ok(not (ewq_test18.onboard('demo', 'みかん') -> 'profile' ->> 'isTester')::boolean, 'ユーザー名だけ demo なら、ふつうのアカウント');
select ewq_test18.raises('select public.demo_add_coins(500)', 'demo_unavailable', 'ふつうのアカウントはコインを足せない');
reset role;

-- ---- 合言葉がないときは、名前 admin は使えない ----
select public.admin_new_passphrase(false);
select ewq_test18.as_user('admin');
set local role authenticated;
select ewq_test18.raises($$select ewq_test18.onboard('ABCDEFGHJKLM', 'admin')$$, 'invalid_input', '合言葉がないときは、名前 admin で始められない');
select ewq_test18.raises($$select public.admin_new_passphrase()$$, 'permission denied%', 'ブラウザからは合言葉を作れない');
reset role;

-- ---- 合言葉を作る（SQL Editor） ----
insert into ewq_test18.vals select 'phrase', public.admin_new_passphrase();
select ewq_test18.ok(ewq_test18.val('phrase') ~ '^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{12}$', '合言葉は見まちがえにくい 12 文字');
select ewq_test18.ok((select hash <> ewq_test18.val('phrase') and position(ewq_test18.val('phrase') in hash) = 0 from private.admin_passphrase),
                     '合言葉そのものは保存しない（ハッシュだけ）');

-- ---- 名前 admin ＋ 合言葉で管理者（キャラクター作成） ----
select ewq_test18.as_user('admin');
set local role authenticated;
select ewq_test18.raises($$select ewq_test18.onboard('ABCDEFGHJKLM', 'admin')$$, 'invalid_input', '名前 admin で合言葉が違えば、エラー');
select ewq_test18.ok((select (s -> 'profile' ->> 'isAdmin')::boolean and s -> 'profile' ->> 'username' = 'admin'
                        from (select ewq_test18.onboard(lower(ewq_test18.val('phrase')), 'Admin')) t(s)),
                     '名前 admin ＋ 合言葉（小文字でもよい）で管理者。ユーザー名は admin で保存');
select ewq_test18.ok((public.admin_get_dashboard() ->> 'today') is not null, '管理者は集計を見られる');
select ewq_test18.ok((public.demo_add_coins(100) ->> 'balance')::integer = 100, '管理者はコインを足せる');
select ewq_test18.ok((public.update_profile('{"username":"かんり"}') -> 'profile' ->> 'isAdmin')::boolean, '管理者はユーザー名を変えても管理者');
select ewq_test18.ok((public.update_character('{"name":"admin"}') ->> 'name') = 'admin', '管理者は名前を admin にできる');
reset role;
select ewq_test18.ok((select is_admin and is_demo and username = 'かんり' from ewq_test18.profile('admin')), '管理者は is_admin と is_demo');
select ewq_test18.ok(not exists (select 1 from public.profiles where private.normalize_passphrase(username) = ewq_test18.val('phrase')),
                     '合言葉はユーザー名に残らない');

-- ---- あとから（マイページ）管理者になる ----
select ewq_test18.as_user('later');
set local role authenticated;
select ewq_test18.onboard('みかん', 'みかん');
select ewq_test18.raises($$select public.update_character('{"name":"admin"}')$$, 'invalid_input', 'ふつうのアカウントは名前を admin にできない');
select ewq_test18.raises($$select public.update_profile(jsonb_build_object('username', ewq_test18.val('phrase')))$$, 'invalid_input',
                         '名前が admin でなければ、合言葉をユーザー名にできない');
select ewq_test18.raises($$select public.update_profile('{"username":"ADMIN"}')$$, 'invalid_input', 'ふつうのアカウントはユーザー名を admin にできない');
select ewq_test18.ok((public.update_profile(jsonb_build_object('username', ewq_test18.val('phrase'), 'characterName', 'admin')) -> 'profile' ->> 'isAdmin')::boolean,
                     'マイページで名前 admin ＋ 合言葉にすると管理者になる');
select ewq_test18.ok((public.update_character('{"name":"admin"}') ->> 'name') = 'admin', '管理者になったあとは名前を admin にできる');
select ewq_test18.ok((public.get_session() -> 'profile' ->> 'username') = 'admin', 'ユーザー名は admin で保存');
reset role;

-- ---- 合言葉の作り直し・使えなくする ----
select ewq_test18.as_user('guess');
set local role authenticated;
select ewq_test18.onboard('みかん', 'みかん');
reset role;
insert into ewq_test18.vals select 'phrase2', public.admin_new_passphrase();
select ewq_test18.as_user('guess');
set local role authenticated;
select ewq_test18.raises($$select public.update_profile(jsonb_build_object('username', ewq_test18.val('phrase'), 'characterName', 'admin'))$$,
                         'invalid_input', '作り直したら、前の合言葉は使えない');
reset role;
select public.admin_new_passphrase(false);
select ewq_test18.as_user('guess');
set local role authenticated;
select ewq_test18.raises($$select public.update_profile(jsonb_build_object('username', ewq_test18.val('phrase2'), 'characterName', 'admin'))$$,
                         'invalid_input', '使えなくしたら、名前で管理者になれない');
reset role;
select ewq_test18.ok((select is_admin from ewq_test18.profile('admin')), '合言葉を使えなくしても、いまの管理者はそのまま');

-- ---- 管理者をやめても、テスト用なら is_demo は残る ----
update public.profiles set is_admin = true where user_id = ewq_test18.id('tester');
select public.admin_grant((select friend_code from ewq_test18.profile('tester')), false);
select ewq_test18.ok((select not is_admin and is_tester and is_demo from ewq_test18.profile('tester')), '管理者をやめても、テスト用のアカウントはテスト用のまま');

-- ---- 028：管理者もデータを削除すると、ふつうのアカウント ----
select ewq_test18.as_user('admin');
set local role authenticated;
select public.delete_my_data();
select ewq_test18.ok(not (public.get_session() -> 'profile' ->> 'isAdmin')::boolean, 'データを削除すると、管理者もやめる（028）');
reset role;
select ewq_test18.ok((select not is_admin and not is_demo from ewq_test18.profile('admin')), '削除のあとは is_admin も is_demo もない');
rollback;
