# GPT で作ったドット絵（元の画像）

`frontend/scripts/art/import-art.ts` が、ここから体・顔・髪の画像を作ります。使わなかった髪のシート（ダウンロードの「ピクセルアート髪型オーバーレイ素材集」など 6 枚）は、ここには入れていません。

基準のキャラ `base_boy.png`・`base_girl.png` は、頭身と頭・顔の大きさの見本です（絵そのものは使いません）。顔は `face_*.png`、髪は `hair_*.png` のシートから切りぬいて、この 2 人の顔と髪の大きさ・位置に合わせます。`hair_long_black.png`・`hair_girl_long_2.png` は今は使っていません（残してあるだけ）。

| ファイル | 元のファイル（ダウンロード） |
|---|---|
| `face_girl_brown.png` | かわいいドット絵の顔.png |
| `body_deep.png` | 16ビット風の白いタンクトップ姿キャラクター.png |
| `body_tan.png` | 褐色肌のドット絵キャラクター_VEVENT.png |
| `body_medium.png` | 温かみのある肌色のピクセルボディ.png |
| `body_light.png` | 顔なし少年のドット絵ボディテンプレート.png |
| `base_girl.png` | ピクセルアートの笑顔の少女.png |
| `base_boy.png` | 笑顔のちびっこ少年ピクセルアート.png |
| `face_boy_brown.png` | 透明キャンバスのピクセル顔オーバーレイ.png |
| `face_blue.png` | 青い瞳のピクセル顔パーツ.png |
| `hair_boy_bob.png` | ehimewalk_sprite_sheet_transparent.png |
| `hair_long_black.png` | 20色髪型ピクセルアート素材集.png |
| `hair_boy_short.png` | 8色のドット絵ヘアスプライトシート.png |
| `hair_girl_bob.png` | 8種の髪型ピクセルアート素材.png |
| `hair_girl_long_1.png` | 16ビット髪型スプライトシート.png |
| `hair_girl_long_2.png` | レトロな髪型ピクセルアート素材集.png |
| `hair_girl_short.png` | 8色ドット絵ヘアスプライトシート.png |
| `hair_girl_short_2.png` | 8色のボブヘア正面・背面スプライトシート.png |
| `hair_long_1.png` | ロングヘア8種ピクセルアートスプライトシート.png |
| `hair_long_2.png` | ツインウェーブヘアのピクセルアート一覧.png |


画像を足したり差し替えたりしたら、`frontend` で `npx jiti scripts/art/import-art.ts` を実行します。
