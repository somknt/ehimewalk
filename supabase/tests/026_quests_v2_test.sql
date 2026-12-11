-- =============================================================================
-- 026_quests_v2.sql（と 027）の動作確認。001〜027 を実行したあとに SQL Editor で実行する（最後に ROLLBACK）
-- 失敗すると「NG: …」で止まる。最後まで通れば成功。本番ではなく、ステージング用のプロジェクトで実行すること
-- =============================================================================
begin;
-- 026 をまだ実行していないときは、ここで止める（このファイルはテスト。026 の本体は migrations/026_quests_v2.sql）
do $$
begin
  if to_regclass('public.daily_missions') is null or to_regclass('public.main_quests') is null then
    raise exception '先に supabase/migrations/026_quests_v2.sql を実行してください（このファイルは動作確認のテストです）';
  end if;
end $$;
create schema ewq_test26;
create table ewq_test26.vals (name text primary key, val text);
grant usage on schema ewq_test26 to authenticated;
grant select on ewq_test26.vals to authenticated;
create function ewq_test26.ok(p_cond boolean, p_label text) returns text language plpgsql as $$
begin
  if p_cond is distinct from true then raise exception 'NG: %', p_label; end if;
  raise notice 'OK: %', p_label;
  return 'OK: ' || p_label;
end;
$$;
create function ewq_test26.raises(p_sql text, p_pattern text, p_label text) returns text language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    if sqlerrm like p_pattern then
      raise notice 'OK: %', p_label;
      return 'OK: ' || p_label;
    end if;
    raise exception 'NG: %（想定と違うエラー：%）', p_label, sqlerrm;
  end;
  raise exception 'NG: %（エラーになりませんでした）', p_label;
end;
$$;
create function ewq_test26.id(p_name text) returns uuid language sql as $$ select val::uuid from ewq_test26.vals where name = p_name; $$;
create function ewq_test26.as_user(p_name text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', ewq_test26.id(p_name), 'role', 'authenticated')::text, true);
  select null::void;
$$;
grant execute on all functions in schema ewq_test26 to authenticated;
create table ewq_test26.results (name text primary key, r jsonb);
grant insert, select, update on ewq_test26.results to authenticated;

-- ---- 設定 ----
select ewq_test26.ok((select count(*) = 7 from public.daily_missions), 'デイリーのミッションは 7 種類（027 で global_1 をなくした）');
select ewq_test26.ok((select count(distinct category) = 4 from public.daily_missions), 'デイリーの種類は 4 つ（アプリ・歩数・チェックイン・ガチャ）');
select ewq_test26.ok((select count(*) = 48 from public.main_quests), 'メインクエストは 48 こ');
select ewq_test26.ok((select bool_and(s.tier = 'large') from public.main_quests q join public.spots s on s.spot_id = q.spot_id),
                     '章のゴールはどれも大スポット');
select ewq_test26.ok((select count(*) = 6 from public.main_quests where kind = 'visit_spot'), '章のゴールは 6 つ（各章に 1 つ）');

insert into ewq_test26.vals values ('a', gen_random_uuid()::text), ('b', gen_random_uuid()::text);
insert into auth.users (id, aud, role, email) select val::uuid, 'authenticated', 'authenticated', name || '@ewq26.example' from ewq_test26.vals;

select ewq_test26.as_user('a');
set local role authenticated;
select public.complete_onboarding('てすと26', 'てすと26',
         '{"gender":"boy","hairStyle":"short","hairColor":"brown","skinTone":"light","eyeColor":"brown"}',
         'top_adventure_tee', 'bottom_denim');

-- ---- デイリークエスト：今日の 4 つ ----
insert into ewq_test26.results select 'board1', public.get_daily_missions();
insert into ewq_test26.results select 'board2', public.get_daily_missions();
select ewq_test26.ok((select jsonb_array_length(r -> 'missions') = 4 from ewq_test26.results where name = 'board1'), '今日のミッションは 4 つ');
select ewq_test26.ok((select r -> 'missions' -> 0 -> 'mission' ->> 'missionId' = 'login' from ewq_test26.results where name = 'board1'),
                     '1 つ目は「アプリをひらく」');
select ewq_test26.ok(
  (select count(distinct d.category) = 4 from ewq_test26.results x, jsonb_array_elements(x.r -> 'missions') m
     join public.daily_missions d on d.mission_id = m -> 'mission' ->> 'missionId' where x.name = 'board1'),
  '同じ種類は 1 日に 1 つだけ');
select ewq_test26.ok((select (select r -> 'missions' from ewq_test26.results where name = 'board1')
                           = (select r -> 'missions' from ewq_test26.results where name = 'board2')),
                     'その日のうちは同じミッション');

-- ---- 「アプリをひらく」（いままでのログインボーナス） ----
insert into ewq_test26.results select 'login', public.claim_daily_mission('login');
select ewq_test26.ok((select (r ->> 'mikanReward')::integer = 10 and (r ->> 'coinReward')::integer = 0 from ewq_test26.results where name = 'login'),
                     '「アプリをひらく」でみかんポイント 10');
select ewq_test26.ok((public.get_point_balance() ->> 'mikanPoints')::integer = 10 and (public.get_point_balance() ->> 'balance')::integer = 0
                     and (public.get_point_balance() ->> 'loginBonusClaimedToday')::boolean,
                     'みかんポイントが増え、コインは増えない。loginBonusClaimedToday が true');
select ewq_test26.raises($$select public.claim_daily_mission('login')$$, 'invalid_input', '同じミッションは 1 日 1 回');
select ewq_test26.raises($$select public.claim_daily_mission('nothing')$$, 'not_found', '今日のミッションにないものは受け取れない');
select ewq_test26.ok(not (public.claim_login_bonus() ->> 'granted')::boolean, '古い claim_login_bonus も、受け取り済みなら granted = false');
reset role;

-- ---- 全部クリアでコイン 50（今日のミッションを、テスト用に 3 つにする） ----
update public.daily_mission_sets set mission_ids = array['login', 'steps_2000', 'gacha_1'] where user_id = ewq_test26.id('a');
select ewq_test26.as_user('a');
set local role authenticated;
select ewq_test26.raises($$select public.claim_daily_mission('steps_2000')$$, 'invalid_input', 'クリアしていないミッションは受け取れない');
reset role;
insert into public.step_records (user_id, step_date, raw_steps, source, verification)
  values (ewq_test26.id('a'), private.jst_today(), 2500, 'device_motion', 'pending');
insert into public.gacha_draws (user_id, item_id, rarity, is_duplicate, cost)
  select ewq_test26.id('a'), item_id, rarity, false, 50 from public.items where acquisition = 'gacha' order by item_id limit 1;
select ewq_test26.as_user('a');
set local role authenticated;
insert into ewq_test26.results select 'steps', public.claim_daily_mission('steps_2000');
select ewq_test26.ok((select (r ->> 'coinReward')::integer = 0 from ewq_test26.results where name = 'steps'), 'まだ全部ではないのでコインは 0');
insert into ewq_test26.results select 'gacha', public.claim_daily_mission('gacha_1');
select ewq_test26.ok((select (r ->> 'coinReward')::integer = 50 and (r -> 'board' ->> 'allClearClaimed')::boolean
                        and (r -> 'balance' ->> 'balance')::integer = 50 and (r -> 'balance' ->> 'mikanPoints')::integer = 30
                        from ewq_test26.results where name = 'gacha'),
                     '最後の 1 つで全部クリア：コイン 50（みかんポイントは 3 つで 30）');

-- ---- メインクエスト ----
insert into ewq_test26.results select 'main1', public.get_main_quests();
select ewq_test26.ok((select jsonb_array_length(r -> 'chapters') = 6 and jsonb_array_length(r -> 'quests') = 48 from ewq_test26.results where name = 'main1'),
                     '6 章・48 こ');
select ewq_test26.ok((select (r -> 'chapters' -> 0 ->> 'unlocked')::boolean and not (r -> 'chapters' -> 1 ->> 'unlocked')::boolean
                        from ewq_test26.results where name = 'main1'),
                     'はじめは第1章だけ開いている');
select ewq_test26.ok((public.claim_main_quest('main_1_1') ->> 'reward')::integer = 20, '合計 1,000 歩（2,500 歩あるいた）で 20 コイン');
select ewq_test26.raises($$select public.claim_main_quest('main_1_1')$$, 'invalid_input', 'メインクエストは 1 回だけ');
select ewq_test26.raises($$select public.claim_main_quest('main_1_6')$$, 'invalid_input', '達成していないクエストは受け取れない');
select ewq_test26.raises($$select public.claim_main_quest('main_2_1')$$, 'invalid_input', '開いていない章は受け取れない');
select ewq_test26.raises($$select public.claim_main_quest('nothing')$$, 'not_found', '存在しないクエスト');
select ewq_test26.raises($$insert into public.main_quest_claims (user_id, quest_id, reward_coins) values (auth.uid(), 'main_1_2', 30)$$,
                         'permission denied%', '受け取りの記録を直接は書けない');
reset role;

-- 章のゴール：松山城を訪れると進む
insert into public.visits (user_id, spot_id, via, verified) values (ewq_test26.id('a'), 'matsuyama_castle', 'list', false);
-- 第1章のほかのクエストを受け取ったことにする（テスト用）
insert into public.main_quest_claims (user_id, quest_id, reward_coins)
  select ewq_test26.id('a'), quest_id, reward_coins from public.main_quests where chapter = 1 and quest_id not in ('main_1_1', 'main_1_gate');
select ewq_test26.as_user('a');
set local role authenticated;
insert into ewq_test26.results select 'gate', public.claim_main_quest('main_1_gate');
select ewq_test26.ok((select (r ->> 'reward')::integer = 100 and (r -> 'board' -> 'chapters' -> 0 ->> 'cleared')::boolean
                        and (r -> 'board' -> 'chapters' -> 1 ->> 'unlocked')::boolean
                        and not (r -> 'board' -> 'chapters' -> 2 ->> 'unlocked')::boolean
                        from ewq_test26.results where name = 'gate'),
                     '松山城を訪れて第1章をクリアすると、第2章が開く（第3章はまだ）');
select ewq_test26.ok((select balance = (select sum(amount) from public.coin_transactions where user_id = ewq_test26.id('a'))
                        from public.coin_balances where user_id = ewq_test26.id('a')),
                     '残高と取引の合計が一致する');

-- ---- 古い claim_login_bonus は「アプリをひらく」を受け取る（コインは付けない） ----
select ewq_test26.as_user('b');
select ewq_test26.ok((public.claim_login_bonus() ->> 'granted')::boolean, '古い claim_login_bonus でも受け取れる');
select ewq_test26.ok((public.get_point_balance() ->> 'balance')::integer = 0 and (public.get_point_balance() ->> 'mikanPoints')::integer = 10,
                     'コインではなく、みかんポイント 10');

-- ---- データ削除で消える ----
select ewq_test26.as_user('a');
select public.delete_my_data();
reset role;
select ewq_test26.ok((select count(*) = 0 from public.daily_mission_sets where user_id = ewq_test26.id('a'))
                     and (select count(*) = 0 from public.main_quest_claims where user_id = ewq_test26.id('a')),
                     'データを消すと、デイリーとメインの記録も消える');
rollback;
