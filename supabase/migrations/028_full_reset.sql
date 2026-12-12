-- =============================================================================
-- EhimeWalk：028 データ削除で、ほんとうに最初の状態に戻す（2026-12-12 決定）。027 のあとに実行する
-- 何回実行してもよい。いまのデータは変えない（これからの削除と名前の変更から効く）
--
-- 1. 「すべてのデータを削除する」（delete_my_data）
--    - いままでの削除（026 の reset_user_data）に足して、AI の利用回数の記録も消す（今日の回数が 5 / 5 に戻る）
--    - 管理者・テスト用のアカウントもやめて、ふつうのアカウントに戻す（is_admin・is_tester を false。
--      is_demo は ABCD-2345 の持ち主だけ残す）。フレンドIDは変えない
--    - 発表用のデータ（demo_prepare_showcase）は reset_user_data だけを使うので、テスト用のまま
-- 2. テスト用のアカウントは、キャラクターの名前とユーザー名がどちらも「デモ」（demo）のときだけ
--    - 名前を変えて保存（update_profile）したときに、どちらかがデモでなくなったら、ふつうのアカウントに戻す
--      （018 では、いちどなったら戻らなかった）
--    - 管理者は、これまでどおり名前の決まりの外
-- =============================================================================

-- ---- 名前とユーザー名から、なるアカウントを決める（018 の内容に、テスト用をやめる決まりを足した） ----
create or replace function private.apply_name_role(p_uid uuid, p_name text, p_username text)
returns text language plpgsql volatile set search_path = '' as $$
declare
  v_admin boolean;
  v_tester boolean;
begin
  select is_admin, is_tester into v_admin, v_tester from public.profiles where user_id = p_uid;
  if v_admin then
    -- 管理者は名前の決まりの外（やめるのは SQL Editor の admin_grant か、データの削除）。合言葉はユーザー名に残さない
    if private.is_admin_passphrase(p_username) then return 'admin'; end if;
    return p_username;
  end if;
  if private.is_admin_name(p_name) then
    if not private.is_admin_passphrase(p_username) then
      perform private.fail('invalid_input', 'キャラクターの名前「admin」は使えません。');
    end if;
    update public.profiles set is_admin = true, is_demo = true, updated_at = pg_catalog.now() where user_id = p_uid;
    return 'admin';
  end if;
  if private.is_admin_name(p_username) or private.is_admin_passphrase(p_username) then
    perform private.fail('invalid_input', 'このユーザー名は使えません。');
  end if;
  if private.is_tester_name(p_name) and private.is_tester_name(p_username) then
    if not v_tester then
      update public.profiles set is_tester = true, is_demo = true, updated_at = pg_catalog.now() where user_id = p_uid;
    end if;
  elsif v_tester then
    -- どちらかがデモでなくなった：ふつうのアカウントに戻す（ABCD-2345 の持ち主は is_demo を残す）
    update public.profiles
       set is_tester = false, is_demo = (friend_code = private.demo_friend_code()), updated_at = pg_catalog.now()
     where user_id = p_uid;
  end if;
  return p_username;
end;
$$;

-- ---- すべてのデータを削除する（001 の内容に、AI の回数と、管理者・テスト用をやめる、を足した） ----
create or replace function public.delete_my_data()
returns void language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_uid();
begin
  perform private.lock_user(v_uid);
  perform private.reset_user_data(v_uid);
  -- AI の利用回数の記録（予約）も消す。今日の回数は 5 / 5 に戻る（アプリ全体の 1 日の上限は、サーバーが別に守る）
  delete from private.ai_quota_reservations where user_id = v_uid;
  -- 管理者・テスト用のアカウントをやめる（次は、名前とユーザー名で決まる）
  update public.profiles
     set is_admin = false, is_tester = false, is_demo = (friend_code = private.demo_friend_code()), updated_at = pg_catalog.now()
   where user_id = v_uid;
end;
$$;

-- ---- 権限 ----
revoke all on function public.delete_my_data() from public, anon, authenticated;
grant execute on function public.delete_my_data() to authenticated;
revoke all on all functions in schema private from public, anon, authenticated;
