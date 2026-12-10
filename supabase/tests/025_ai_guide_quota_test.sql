-- =============================================================================
-- 025_ai_guide_quota.sql の動作確認。001〜025 を実行したあとに SQL Editor で実行する（最後に ROLLBACK）
-- 失敗すると「NG: …」で止まる。最後まで通れば成功。本番ではなく、ステージング用のプロジェクトで実行すること
-- =============================================================================
begin;
create schema ewq_test25;
create table ewq_test25.vals (name text primary key, val text);
create function ewq_test25.ok(p_cond boolean, p_label text) returns text language plpgsql as $$
begin
  if p_cond is distinct from true then raise exception 'NG: %', p_label; end if;
  raise notice 'OK: %', p_label;
  return 'OK: ' || p_label;
end;
$$;
create function ewq_test25.id(p_name text) returns uuid language sql as $$ select val::uuid from ewq_test25.vals where name = p_name; $$;
create function ewq_test25.raises(p_sql text, p_label text) returns text language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when insufficient_privilege then
    raise notice 'OK: %', p_label;
    return 'OK: ' || p_label;
  end;
  raise exception 'NG: % (エラーにならなかった)', p_label;
end;
$$;
grant usage on schema ewq_test25 to authenticated;
grant select on ewq_test25.vals to authenticated;
grant execute on all functions in schema ewq_test25 to authenticated;

insert into ewq_test25.vals values ('a', gen_random_uuid()::text), ('b', gen_random_uuid()::text);
insert into auth.users (id, aud, role, email) select val::uuid, 'authenticated', 'authenticated', name || '@ewq25.example' from ewq_test25.vals;
select ewq_test25.ok((select count(*) = 2 from public.profiles where user_id in (ewq_test25.id('a'), ewq_test25.id('b'))), 'テスト用のユーザー 2 人');

-- ---- 1 人 1 日 5 回 ----
select ewq_test25.ok((public.ai_guide_quota_status(ewq_test25.id('a')) ->> 'remainingToday')::integer = 5, 'はじめはガイド 5 回');
create table ewq_test25.res (n integer, r jsonb);
insert into ewq_test25.res select g, public.ai_guide_quota_reserve(ewq_test25.id('a')) from generate_series(1, 6) g;
select ewq_test25.ok((select count(*) = 5 from ewq_test25.res where (r ->> 'ok')::boolean), '5 回まで予約できる');
select ewq_test25.ok((select r ->> 'reason' = 'user_limit' and (r ->> 'remainingToday')::integer = 0 from ewq_test25.res where n = 6), '6 回目は user_limit');
select ewq_test25.ok((public.ai_guide_quota_status(ewq_test25.id('a')) ->> 'remainingToday')::integer = 0, '使い切ると残り 0');

-- ---- クエストとは別に数える ----
select ewq_test25.ok((public.ai_quota_status(ewq_test25.id('a')) ->> 'remainingToday')::integer = 5, 'ガイドを使い切っても、クエストは 5 回のまま');
select ewq_test25.ok((public.ai_quota_reserve(ewq_test25.id('a')) ->> 'ok')::boolean, 'クエストは予約できる');
select ewq_test25.ok((public.ai_guide_quota_status(ewq_test25.id('a')) ->> 'remainingToday')::integer = 0, 'クエストを使ってもガイドは増えない');
select ewq_test25.ok((public.ai_quota_status(ewq_test25.id('a')) ->> 'remainingToday')::integer = 4, 'クエストは 4 回に');

-- ---- 取り消すと戻る（クエストと同じ関数） ----
select ewq_test25.ok(public.ai_quota_release(((select r from ewq_test25.res where n = 1) ->> 'reservationId')::uuid), 'ガイドの予約を取り消せる');
select ewq_test25.ok((public.ai_guide_quota_status(ewq_test25.id('a')) ->> 'remainingToday')::integer = 1, '取り消すと 1 回戻る');
select ewq_test25.ok(public.ai_quota_commit(((select r from ewq_test25.res where n = 2) ->> 'reservationId')::uuid), 'ガイドの予約を「使った」にできる');

-- ---- アプリ全体の上限も別 ----
select ewq_test25.ok(((public.ai_guide_quota_reserve(ewq_test25.id('b'), 4)) ->> 'reason') = 'global_limit',
                     'ガイドのアプリ全体の上限（4）に、ガイドの予約だけを数える（クエストの予約は数えない）');
select ewq_test25.ok(((public.ai_quota_reserve(ewq_test25.id('b'), 1)) ->> 'reason') = 'global_limit',
                     'クエストのアプリ全体の上限（1）には、クエストの予約だけを数える');
select ewq_test25.ok((select count(*) = 0 from private.ai_quota_reservations where kind not in ('quest', 'guide')), '種類は quest か guide だけ');

-- ---- ブラウザ（authenticated）からは呼べない ----
select set_config('request.jwt.claims', json_build_object('sub', ewq_test25.id('a'), 'role', 'authenticated')::text, true);
set local role authenticated;
select ewq_test25.raises($$select public.ai_guide_quota_reserve('$$ || ewq_test25.id('a') || $$')$$, 'ブラウザからはガイドの予約を呼べない');
select ewq_test25.raises($$select public.ai_guide_quota_status('$$ || ewq_test25.id('a') || $$')$$, 'ブラウザからはガイドの残り回数を呼べない');
reset role;
rollback;
