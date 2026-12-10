-- =============================================================================
-- EhimeWalk：024 ガチャでウルトラレア（SSR）が重複したときのコインを 50 → 100 にする（2026-12-10 決定）。
-- 023 のあとに実行する。何回実行してもよい。データは消さない
--
-- - ほかのレア度（N 5・R 15・SR 30）と、重複のみかんポイント（023）は変えない
-- - 001 の制約では変換コインは 50 まで。100 まで入るように広げる
-- - draw_gacha は gacha_rates の値を読むので、関数は変えない
-- - 画面の値は frontend/src/data/items.ts の GACHA_DUPLICATE_COINS（同じにする）
-- =============================================================================

alter table public.gacha_rates drop constraint if exists gacha_rates_duplicate_coins_check;
alter table public.gacha_rates add constraint gacha_rates_duplicate_coins_check
  check (duplicate_coins >= 0 and duplicate_coins <= 100);

update public.gacha_rates set duplicate_coins = 100 where rarity = 'SSR';
