-- =============================================================================
-- EhimeWalk：016 チェックインできる範囲を、どのスポットも 80m 以上にする（2026-12-08 決定）。015 のあとに実行する
-- 何回実行してもよい。データは消さない
--
-- - 地図では、自分のまわりの円（半径 80m）の中のスポットをタップするとチェックインする
--   サーバーの判定が円より厳しいと「まだ離れています」になるので、チェックインの半径を 80m より小さくしない
-- - 小スポット：50m → 80m（GPS の誤差として最大 30m を足すのは前と同じ）
-- - 中・大スポット：80m より小さいもの（55m・70m など）だけ 80m にする。100m・150m はそのまま
-- - 011 を実行し直すと spot_reward_rules の小スポットの既定の半径が 50m に戻る。そのときは 016 も実行し直す
--   （スポットの行の半径は 80m のまま残るので、判定は変わらない）
-- - 画面の値は frontend/src/domain/checkin.ts の REACH_RADIUS_M
-- =============================================================================
update public.spot_reward_rules set default_radius_m = 80 where tier = 'small' and default_radius_m < 80;
update public.spots set checkin_radius_m = 80, updated_at = pg_catalog.now()
 where checkin_radius_m is not null and checkin_radius_m < 80;

do $$
begin
  raise notice '半径が 80m より小さいスポット：% 件（0 なら完了）',
    (select count(*) from public.spots where checkin_radius_m is not null and checkin_radius_m < 80);
end;
$$;
