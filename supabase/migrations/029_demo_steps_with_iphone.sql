-- =============================================================================
-- EhimeWalk：029 iPhone の歩数を取り込んだ日にも、テスト用の操作で歩数を足せるようにする（2026-12-12 決定）。028 のあとに実行する
-- 何回実行してもよい。データは消さない
--
-- - 001 の demo_add_steps は、その日の歩数が iPhone（healthkit）・Android（health_connect）から来ていると断っていた。
--   発表ではテスト用のアカウントで iPhone の取り込みとテスト用の操作を両方使うので、断らないようにする
-- - 足した歩数は、これまでどおり「テストで追加」（demo_added_steps）として別に記録し、その日はランキングに入らない（excluded）。
--   iPhone から取り込んだ歩数（raw_steps）はそのまま残る
-- - みかんポイントは、これまでどおり合計の歩数の 100 歩で 1（付与済みとの差分だけ）
-- =============================================================================

create or replace function public.demo_add_steps(p_steps integer)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_uid();
  v_today date := private.jst_today();
  v_awarded integer;
begin
  perform private.require_demo(v_uid);
  if p_steps is null or p_steps not in (100, 1000, 5000, 10000) then
    perform private.fail('demo_unavailable', '追加できる歩数ではありません。');
  end if;
  perform private.lock_user(v_uid);
  -- その日の記録がなければ、端末のセンサーの日として作る（あれば取得元はそのまま）
  insert into public.step_records (user_id, step_date, raw_steps, demo_added_steps, source, verification)
  values (v_uid, v_today, 0, p_steps, 'device_motion', 'excluded')
  on conflict (user_id, step_date) do update
     set demo_added_steps = least(100000, public.step_records.demo_added_steps + excluded.demo_added_steps),
         verification = 'excluded', synced_at = pg_catalog.now();
  v_awarded := private.award_step_coins(v_uid, v_today);
  insert into public.demo_history (user_id, kind, amount, awarded_coins) values (v_uid, 'steps', p_steps, v_awarded);
  return jsonb_build_object(
    'todaySteps', (select steps from public.step_records where user_id = v_uid and step_date = v_today),
    'awardedPoints', v_awarded,
    'balance', private.balance_json(v_uid));
end;
$$;

revoke all on function public.demo_add_steps(integer) from public, anon, authenticated;
grant execute on function public.demo_add_steps(integer) to authenticated;
