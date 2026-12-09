-- =============================================================================
-- 020_friends_safety.sql の動作確認。001〜020 を実行したあとに SQL Editor で実行する（最後に ROLLBACK）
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
-- フレンドIDは、利用者の立場では他人の分を直接読めないため、テストの最初に控えておく（vals の「名前_code」）
create function ewq_test19.code(p_name text) returns text language sql as $$ select val from ewq_test19.vals where name = p_name || '_code'; $$;
create function ewq_test19.as_user(p_name text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', ewq_test19.id(p_name), 'role', 'authenticated')::text, true);
  select null::void;
$$;
create function ewq_test19.onboard(p_username text) returns jsonb language sql as $$
  select public.complete_onboarding(p_username, 'みかん', '{"hairStyle":"short","hairColor":"brown","skinTone":"light","eyeColor":"brown"}',
                                    'top_adventure_tee', 'bottom_denim');
$$;
grant execute on all functions in schema ewq_test19 to authenticated;

insert into ewq_test19.vals values
  ('a', gen_random_uuid()::text), ('b', gen_random_uuid()::text), ('c', gen_random_uuid()::text), ('admin', gen_random_uuid()::text);
insert into auth.users (id, aud, role, email) select val::uuid, 'authenticated', 'authenticated', name || '@ewq19.example' from ewq_test19.vals;

select ewq_test19.as_user('a'); set local role authenticated; select ewq_test19.onboard('てすとA'); reset role;
select ewq_test19.as_user('b'); set local role authenticated; select ewq_test19.onboard('てすとB'); reset role;
select ewq_test19.as_user('c'); set local role authenticated; select ewq_test19.onboard('てすとC'); reset role;
select ewq_test19.as_user('admin'); set local role authenticated; select ewq_test19.onboard('かんりしゃ'); reset role;
insert into ewq_test19.vals select v.name || '_code', p.friend_code from ewq_test19.vals v join public.profiles p on p.user_id = v.val::uuid;
select public.admin_grant(ewq_test19.code('admin'));

-- 今週の歩数（a：3,000 / b：9,000 / c：6,000。センサーの歩数＝pending）
insert into public.step_records (user_id, step_date, raw_steps, source, verification)
select ewq_test19.id(n), private.jst_today(), s, 'device_motion', 'pending'
  from (values ('a', 3000), ('b', 9000), ('c', 6000)) t(n, s);

-- ---- 1・2. 届いた応援と、今日の回数 ----
select ewq_test19.as_user('a');
set local role authenticated;
select public.send_friend_request(ewq_test19.code('b'));
reset role;
select ewq_test19.as_user('b');
set local role authenticated;
select public.respond_friend_request(ewq_test19.id('a'), true);
select ewq_test19.ok((public.get_friends() ->> 'cheerLimit')::int = 3, '応援の1日の上限が届く');
select public.send_cheer(ewq_test19.id('a'), 'nice');
select public.send_cheer(ewq_test19.id('a'), 'fight');
select ewq_test19.ok((public.get_friends() -> 'friends' -> 0 ->> 'cheersToday')::int = 2, '今日送った応援の回数（2回）');
reset role;

select ewq_test19.as_user('a');
set local role authenticated;
select ewq_test19.ok((select jsonb_array_length(d -> 'receivedCheers') = 2
                        and d -> 'receivedCheers' -> 0 ->> 'fromUsername' = 'てすとB'
                        and d -> 'receivedCheers' -> 0 ->> 'reaction' = 'fight'
                        and (d -> 'receivedCheers' -> 0 ->> 'seen')::boolean = false
                        and (d ->> 'unseenCheers')::int = 2
                        from (select public.get_friends()) t(d)), '届いた応援が、新しい順・送った人の名前つきで見える');
select ewq_test19.ok((public.get_social_badge() ->> 'unseenCheers')::int = 2, 'しるし：まだ見ていない応援 2件');
select public.mark_cheers_seen();
select ewq_test19.ok((select (d ->> 'unseenCheers')::int = 0 and (d -> 'receivedCheers' -> 0 ->> 'seen')::boolean
                        from (select public.get_friends()) t(d)), '見たことにすると、まだ見ていない応援は 0 件');
reset role;

-- ---- 3. しるし：届いた申請の数 ----
select ewq_test19.as_user('c');
set local role authenticated;
select public.send_friend_request(ewq_test19.code('a'));
reset role;
select ewq_test19.as_user('a');
set local role authenticated;
select ewq_test19.ok((public.get_social_badge() ->> 'incomingRequests')::int = 1, 'しるし：届いた申請 1件');
reset role;

-- ---- 5. 本当の順位 ----
select ewq_test19.as_user('a');
set local role authenticated;
select ewq_test19.ok((public.get_ranking('all', 'web') -> 'me' ->> 'referenceRank')::int
                      = 1 + (select count(*) from jsonb_array_elements(public.get_ranking('all', 'web') -> 'entries') e
                              where not (e ->> 'isMe')::boolean and (e ->> 'weeklySteps')::int > 3000),
                     '自分の順位が、自分より歩数の多い人の数 + 1');
select ewq_test19.ok((public.get_ranking('friends', 'web') -> 'me' ->> 'referenceRank')::int = 2, 'フレンドランキングでの順位（b の次）');
reset role;

-- ---- 3. ブロック ----
select ewq_test19.as_user('a');
set local role authenticated;
select ewq_test19.ok((select jsonb_array_length(d -> 'friends') = 0 and jsonb_array_length(d -> 'blocked') = 1
                        and d -> 'blocked' -> 0 ->> 'username' = 'てすとB'
                        from (select public.block_user(ewq_test19.id('b'))) t(d)), 'ブロックするとフレンドでなくなり、ブロックの一覧に入る');
select ewq_test19.ok(jsonb_array_length(public.get_friends() -> 'receivedCheers') = 0, 'ブロックした相手の応援は見えない');
select ewq_test19.ok((public.find_user_by_friend_code(ewq_test19.code('b')) ->> 'relation') = 'blocked', '検索すると「ブロック中」');
select ewq_test19.raises(format('select public.send_friend_request(%L)', ewq_test19.code('b')), 'invalid_input', 'ブロック中の相手には申請できない');
select ewq_test19.raises(format('select public.send_cheer(%L, %L)', ewq_test19.id('b'), 'nice'), 'not_found', 'ブロック中の相手には応援できない');
select ewq_test19.ok(not exists (select 1 from jsonb_array_elements(public.get_ranking('all', 'web') -> 'entries') e
                                  where (e ->> 'userId')::uuid = ewq_test19.id('b')), 'ブロックした相手はランキングに出ない');
select ewq_test19.raises(format('select public.block_user(%L)', ewq_test19.id('a')), 'not_found', '自分はブロックできない');
reset role;

select ewq_test19.as_user('b');
set local role authenticated;
select ewq_test19.ok(public.find_user_by_friend_code(ewq_test19.code('a')) is null, 'ブロックされた側が探しても「見つかりません」');
select ewq_test19.raises(format('select public.send_friend_request(%L)', ewq_test19.code('a')), 'not_found', 'ブロックされた側の申請も「見つかりません」');
select ewq_test19.raises(format('select public.send_cheer(%L, %L)', ewq_test19.id('a'), 'nice'), 'not_found', 'ブロックされた側は応援できない');
reset role;

select ewq_test19.as_user('a');
set local role authenticated;
select ewq_test19.ok(jsonb_array_length(public.unblock_user(ewq_test19.id('b')) -> 'blocked') = 0, 'ブロックを解除できる');
select ewq_test19.ok((public.find_user_by_friend_code(ewq_test19.code('b')) ->> 'relation') = 'none', '解除しても、フレンドには戻らない');
select ewq_test19.raises('select * from public.user_blocks', 'permission denied%', 'ブロックの表は直接読めない');
reset role;

-- ---- 4. 管理者が名前を直す ----
select ewq_test19.as_user('c');
set local role authenticated;
select ewq_test19.raises(format('select public.admin_rename_user(%L, %L)', ewq_test19.code('a'), 'なおした'), 'demo_unavailable',
                         '管理者でない人は名前を直せない');
reset role;
select ewq_test19.as_user('admin');
set local role authenticated;
select ewq_test19.ok((public.admin_rename_user(ewq_test19.code('a'), ' なおした ') -> 'profile' ->> 'username') = 'なおした',
                     '管理者は、フレンドIDで指定して名前を直せる');
select ewq_test19.raises(format('select public.admin_rename_user(%L, %L)', ewq_test19.code('a'), 'ＡＤＭＩＮ'), 'invalid_input',
                         '「admin」には直せない');
select ewq_test19.raises(format('select public.admin_rename_user(%L, %L)', ewq_test19.code('a'), repeat('あ', 13)), 'invalid_input',
                         '13文字以上には直せない');
select ewq_test19.raises($$select public.admin_rename_user('ZZZZ-9999', 'なまえ')$$, 'not_found', 'ないIDはエラー');
reset role;

-- ---- データ削除：自分がしたブロックは消え、ほかの人からのブロックは残る ----
select ewq_test19.as_user('a');
set local role authenticated;
select public.block_user(ewq_test19.id('c'));
reset role;
select ewq_test19.as_user('b');
set local role authenticated;
select public.block_user(ewq_test19.id('a'));
reset role;
select ewq_test19.as_user('a');
set local role authenticated;
select public.delete_my_data();
reset role;
select ewq_test19.ok(not exists (select 1 from public.user_blocks where blocker = ewq_test19.id('a'))
                     and exists (select 1 from public.user_blocks where blocker = ewq_test19.id('b') and blocked = ewq_test19.id('a')),
                     'データ削除：自分がしたブロックは消え、ほかの人からのブロックは残る');
rollback;
