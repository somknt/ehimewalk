-- =============================================================================
-- EhimeWalk：022 ガチャに愛媛のアイテム 28 種を足す（2026-12-10 決定）。021 のあとに、別の実行で実行する
-- 何回実行してもよい。データは消さない（同じ item_id があれば名前・種類・レア度を上書きする）
--
-- - 画面の絵と説明は frontend/src/data/ehimeGachaItems.ts（item_id・名前・種類・レア度はここと同じにする）
-- - ガチャ（draw_gacha）は acquisition = 'gacha' のアイテムから選ぶので、関数は変えない。
--   レア度ごとの確率（gacha_rates）も変えない（N 60%・R 30%・SR 9%・SSR 1%）
-- - 食べ物（slot = 'food'）は 021 で足した種類。021 を実行していないと、ここで止まる
-- =============================================================================

do $$
begin
  if not exists (select 1 from pg_catalog.pg_enum e join pg_catalog.pg_type t on t.oid = e.enumtypid
                  where t.typname = 'equip_slot' and e.enumlabel = 'food') then
    raise exception '先に 021_food_slot.sql を実行してください（装備の種類に food がありません）';
  end if;
end $$;

insert into public.items (item_id, name, slot, rarity, acquisition, starter_choice, is_default_starter, sort_order) values
  -- 上の服
  ('top_iyo_kasuri_happi', '伊予絣のはっぴ', 'top', 'N', 'gacha', null, false, 40),
  ('top_uwakai_fisher', '宇和海の漁師シャツ', 'top', 'N', 'gacha', null, false, 41),
  ('top_shimanami_jersey', 'しまなみサイクルジャージ', 'top', 'R', 'gacha', null, false, 42),
  ('top_henro_byakue', 'お遍路の白衣', 'top', 'R', 'gacha', null, false, 43),
  ('top_iyo_kacchu', '伊予の甲冑', 'top', 'SR', 'gacha', null, false, 44),
  ('top_ushioni', '牛鬼の衣装', 'top', 'SSR', 'gacha', null, false, 45),
  -- 下の服
  ('bottom_iyo_kasuri_monpe', '伊予絣のもんぺ', 'bottom', 'N', 'gacha', null, false, 46),
  ('bottom_cycle_pants', 'サイクルパンツ', 'bottom', 'R', 'gacha', null, false, 47),
  -- 靴
  ('shoes_henro_waraji', 'お遍路のわらじ', 'shoes', 'N', 'gacha', null, false, 48),
  ('shoes_ishizuchi_boots', '石鎚山の登山靴', 'shoes', 'R', 'gacha', null, false, 49),
  -- 頭
  ('head_henro_sugegasa', 'お遍路の菅笠', 'head', 'N', 'gacha', null, false, 50),
  ('head_cycle_helmet', 'サイクルヘルメット', 'head', 'R', 'gacha', null, false, 51),
  -- アクセサリー
  ('accessory_tobe_pendant', '砥部焼のペンダント', 'accessory', 'R', 'gacha', null, false, 52),
  ('accessory_mizuhiki_brooch', '伊予水引のブローチ', 'accessory', 'SR', 'gacha', null, false, 53),
  ('accessory_uwakai_pearl', '宇和海真珠のネックレス', 'accessory', 'SSR', 'gacha', null, false, 54),
  -- 背景
  ('bg_uchiko_street', '内子の町並み', 'background', 'N', 'gacha', null, false, 55),
  ('bg_kurushima_bridge', '来島海峡大橋', 'background', 'R', 'gacha', null, false, 56),
  ('bg_ishizuchi_unkai', '石鎚山の雲海', 'background', 'SR', 'gacha', null, false, 57),
  -- ペット
  ('pet_aoshima_cat', '青島のねこ', 'pet', 'R', 'gacha', null, false, 58),
  ('pet_uwajima_madai', '宇和島の真鯛', 'pet', 'SR', 'gacha', null, false, 59),
  -- 食べ物（右手に持つ）
  ('food_mikan', 'みかん', 'food', 'N', 'gacha', null, false, 60),
  ('food_jakoten', 'じゃこ天', 'food', 'N', 'gacha', null, false, 61),
  ('food_imabari_yakitori', '今治焼き鳥', 'food', 'N', 'gacha', null, false, 62),
  ('food_bocchan_dango', '坊っちゃん団子', 'food', 'R', 'gacha', null, false, 63),
  ('food_iyo_tart', '伊予のタルト', 'food', 'R', 'gacha', null, false, 64),
  ('food_mikan_juice', 'みかんジュース', 'food', 'R', 'gacha', null, false, 65),
  ('food_uwajima_taimeshi', '宇和島鯛めし', 'food', 'SR', 'gacha', null, false, 66),
  ('food_golden_mikan', '黄金みかん', 'food', 'SSR', 'gacha', null, false, 67)
on conflict (item_id) do update set
  name = excluded.name, slot = excluded.slot, rarity = excluded.rarity, acquisition = excluded.acquisition,
  starter_choice = excluded.starter_choice, is_default_starter = excluded.is_default_starter, sort_order = excluded.sort_order;
