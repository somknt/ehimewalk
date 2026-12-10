-- =============================================================================
-- EhimeWalk：025 AI 観光ガイドの利用回数を、AI 散策クエストと別に数える（2026-12-10 決定）。024 のあとに実行する
-- 何回実行してもよい。データは消さない
--
-- - 1 人 1 日：クエスト 5 回（いままでどおり）＋ ガイド 5 回。合わせて 10 回（学校の指定の上限）
-- - アプリ全体の 1 日の上限も、クエストとガイドで別々に数える（上限の値はサーバー＝Vercel が渡す。既定 200）
-- - 予約の記録（private.ai_quota_reservations）に kind（'quest' / 'guide'）を足す。いままでの記録はクエスト
-- - 予約を「使った」にする（ai_quota_commit）・取り消す（ai_quota_release）は、クエストと同じ関数を使う
-- - サーバー（backend/src/limits/supabaseQuota.ts）は ai_guide_quota_status・ai_guide_quota_reserve を呼ぶ
-- =============================================================================

alter table private.ai_quota_reservations add column if not exists kind text not null default 'quest';
alter table private.ai_quota_reservations drop constraint if exists ai_quota_reservations_kind_check;
alter table private.ai_quota_reservations add constraint ai_quota_reservations_kind_check check (kind in ('quest', 'guide'));
create index if not exists ai_quota_kind_day_idx on private.ai_quota_reservations (kind, quota_date, user_id);

-- 1 人 1 日の AI 観光ガイドの上限（backend の AI_GUIDE_USER_DAILY_LIMIT の既定と同じ）
create or replace function private.ai_guide_daily_limit()
returns integer language sql immutable set search_path = '' as $$ select 5 $$;

-- 今日使った回数（001 の内容に、種類の条件を足した。クエストだけを数える）
create or replace function private.ai_used_today(p_user_id uuid)
returns integer language sql stable set search_path = '' as $$
  select count(*)::integer from private.ai_quota_reservations
   where user_id = p_user_id and quota_date = private.jst_today() and status <> 'released' and kind = 'quest';
$$;

create or replace function private.ai_guide_used_today(p_user_id uuid)
returns integer language sql stable set search_path = '' as $$
  select count(*)::integer from private.ai_quota_reservations
   where user_id = p_user_id and quota_date = private.jst_today() and status <> 'released' and kind = 'guide';
$$;

-- クエストの予約（001 の内容に、アプリ全体の数をクエストだけにする条件を足した）
create or replace function public.ai_quota_reserve(p_user_id uuid, p_global_limit integer default 200)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_today date := private.jst_today();
  v_used integer;
  v_global integer;
  v_id uuid;
begin
  if not exists (select 1 from public.profiles where user_id = p_user_id) then
    perform private.fail('not_found', 'ユーザーが見つかりません。');
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('ewq_ai_quota:' || private.date_key(v_today), 0));
  v_used := private.ai_used_today(p_user_id);
  if v_used >= private.ai_daily_limit() then
    return jsonb_build_object('ok', false, 'reason', 'user_limit', 'remainingToday', 0);
  end if;
  select count(*) into v_global from private.ai_quota_reservations
   where quota_date = v_today and status <> 'released' and kind = 'quest';
  if v_global >= greatest(1, least(coalesce(p_global_limit, 200), 10000)) then
    return jsonb_build_object('ok', false, 'reason', 'global_limit', 'remainingToday', private.ai_daily_limit() - v_used);
  end if;
  insert into private.ai_quota_reservations (user_id, quota_date, kind) values (p_user_id, v_today, 'quest') returning reservation_id into v_id;
  return jsonb_build_object('ok', true, 'reservationId', v_id, 'remainingToday', private.ai_daily_limit() - v_used - 1);
end;
$$;

-- AI 観光ガイドの予約（service_role 専用）。上限を超えるときは AI を呼ぶ前に断る
create or replace function public.ai_guide_quota_reserve(p_user_id uuid, p_global_limit integer default 200)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_today date := private.jst_today();
  v_used integer;
  v_global integer;
  v_id uuid;
begin
  if not exists (select 1 from public.profiles where user_id = p_user_id) then
    perform private.fail('not_found', 'ユーザーが見つかりません。');
  end if;
  -- クエストと同じ鍵で順番に処理する（同時に呼ばれても上限を超えない）
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('ewq_ai_quota:' || private.date_key(v_today), 0));
  v_used := private.ai_guide_used_today(p_user_id);
  if v_used >= private.ai_guide_daily_limit() then
    return jsonb_build_object('ok', false, 'reason', 'user_limit', 'remainingToday', 0);
  end if;
  select count(*) into v_global from private.ai_quota_reservations
   where quota_date = v_today and status <> 'released' and kind = 'guide';
  if v_global >= greatest(1, least(coalesce(p_global_limit, 200), 10000)) then
    return jsonb_build_object('ok', false, 'reason', 'global_limit', 'remainingToday', private.ai_guide_daily_limit() - v_used);
  end if;
  insert into private.ai_quota_reservations (user_id, quota_date, kind) values (p_user_id, v_today, 'guide') returning reservation_id into v_id;
  return jsonb_build_object('ok', true, 'reservationId', v_id, 'remainingToday', private.ai_guide_daily_limit() - v_used - 1);
end;
$$;

-- AI 観光ガイドの今日の残り回数（service_role 専用）
create or replace function public.ai_guide_quota_status(p_user_id uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.profiles where user_id = p_user_id) then
    perform private.fail('not_found', 'ユーザーが見つかりません。');
  end if;
  return jsonb_build_object('remainingToday', greatest(0, private.ai_guide_daily_limit() - private.ai_guide_used_today(p_user_id)),
                            'dailyLimit', private.ai_guide_daily_limit());
end;
$$;

revoke all on function public.ai_guide_quota_reserve(uuid, integer) from public, anon, authenticated;
revoke all on function public.ai_guide_quota_status(uuid) from public, anon, authenticated;
grant execute on function public.ai_guide_quota_reserve(uuid, integer) to service_role;
grant execute on function public.ai_guide_quota_status(uuid) to service_role;
