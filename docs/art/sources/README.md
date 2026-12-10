# GPT で作ったドット絵（元の画像）

`frontend/scripts/art/import-art.ts` が、ここから体・顔・髪の画像を作ります。使わなかった髪のシート（ダウンロードの「ピクセルアート髪型オーバーレイ素材集」など 6 枚）は、ここには入れていません。

顔（目・まゆ・ほっぺ・口）は、基準のキャラ `base_boy.png`・`base_girl.png` の顔をそのまま使います。ほかの髪型も、この 2 人の頭の大きさに合わせます。`face_*.png` は今は使っていません（残してあるだけ）。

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


画像を足したり差し替えたりしたら、`frontend` で `npx jiti scripts/art/import-art.ts` を実行します。
