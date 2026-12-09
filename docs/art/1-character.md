# キャラクター（基準の体・体・顔・髪）（78 枚）

最初に作るファイルです。いちばん上の「基準の体（男の子）」が、ほかのすべての絵の位置合わせの元になります。

プロンプトは 1 つ送れば 1 枚描けるようにしています（画風と決まりを毎回入れています）。書いてある「添付」の画像といっしょに送ってください。進め方は [README](README.md) にあります。

`frontend/scripts/art/build-art-prompts.ts` が作ったファイルです（手で直さない）。

## 基準の体（男の子）

保存するファイル名：`base/base_boy.png`　／　添付：`reference/ref_boy.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
スマホゲーム「EhimeWalk」（愛媛を歩いて冒険する）の主人公の「基準の体」（男の子）を描いてください。
添付 1 枚目は、いまのキャラ（小さなドット絵を拡大したもの）。頭身・体形・ポーズ・雰囲気はこのままで、点を細かくして質を上げる（髪の束・服のしわ・ハイライトが描ける細かさ）。口と鼻は描かない。
まっすぐ立ち、腕は体から少し離して下ろし、足は少し開く。横の真ん中に立ち、頭のてっぺんは上から 16 マス目、足の裏は下から 6 マス目。
肌 #ffe0c4、髪は茶色（#7a4a2a）のショート、目は茶色（#5a3520）。白いタンクトップと短パンだけ、はだし。
顔は目が主役：縦長の点の目（2×3 マスくらい。色は指定の目の色、ペットは焦げ茶）に白い光を 1 マス。口と鼻は描かない（目で表情を伝える）。まゆ（1 マスの細い線）とほっぺの薄い赤み（1〜2 マス）は、かわいく見えるなら入れてよい。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。
```

## 基準の体（女の子）

保存するファイル名：`base/base_girl.png`　／　添付：`reference/ref_girl.png`、`base/base_boy.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
スマホゲーム「EhimeWalk」（愛媛を歩いて冒険する）の主人公の「基準の体」（女の子）を描いてください。
添付 1 枚目は、いまのキャラ（小さなドット絵を拡大したもの）。頭身・体形・ポーズ・雰囲気はこのままで、点を細かくして質を上げる（髪の束・服のしわ・ハイライトが描ける細かさ）。口と鼻は描かない。
添付 2 枚目の男の子の基準の体と、立ち位置・頭と体の大きさ・ポーズをまったく同じにする。目に 1 マスのまつげを付けて、女の子らしく。
まっすぐ立ち、腕は体から少し離して下ろし、足は少し開く。横の真ん中に立ち、頭のてっぺんは上から 16 マス目、足の裏は下から 6 マス目。
肌 #ffe0c4、髪は茶色（#7a4a2a）のショート、目は茶色（#5a3520）。白いタンクトップと短パンだけ、はだし。
顔は目が主役：縦長の点の目（2×3 マスくらい。色は指定の目の色、ペットは焦げ茶）に白い光を 1 マス。口と鼻は描かない（目で表情を伝える）。まゆ（1 マスの細い線）とほっぺの薄い赤み（1〜2 マス）は、かわいく見えるなら入れてよい。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。
```

## 体（男の子・肌「あかるい」）

保存するファイル名：`base/body_boy_light.png`　／　添付：`base/base_boy.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（男の子）から、髪と顔のパーツ（目・まゆ・ほっぺ）を消した「体だけ」を描いてください。肌の色は #ffe0c4。白いインナーと耳は残す。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 体（男の子・肌「ふつう」）

保存するファイル名：`base/body_boy_medium.png`　／　添付：`base/base_boy.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（男の子）から、髪と顔のパーツ（目・まゆ・ほっぺ）を消した「体だけ」を描いてください。肌の色は #f4c48f。白いインナーと耳は残す。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 体（男の子・肌「こんがり」）

保存するファイル名：`base/body_boy_tan.png`　／　添付：`base/base_boy.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（男の子）から、髪と顔のパーツ（目・まゆ・ほっぺ）を消した「体だけ」を描いてください。肌の色は #c98a55。白いインナーと耳は残す。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 体（男の子・肌「こい」）

保存するファイル名：`base/body_boy_deep.png`　／　添付：`base/base_boy.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（男の子）から、髪と顔のパーツ（目・まゆ・ほっぺ）を消した「体だけ」を描いてください。肌の色は #8d5a3b。白いインナーと耳は残す。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 目（男の子・目「ちゃいろ」）

保存するファイル名：`base/face_boy_brown.png`　／　添付：`base/base_boy.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（男の子）の顔のパーツ（目と、入れるならまゆ・ほっぺ）だけを描いてください。目の色は #5a3520。
顔は目が主役：縦長の点の目（2×3 マスくらい。色は指定の目の色、ペットは焦げ茶）に白い光を 1 マス。口と鼻は描かない（目で表情を伝える）。まゆ（1 マスの細い線）とほっぺの薄い赤み（1〜2 マス）は、かわいく見えるなら入れてよい。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 目（男の子・目「くろ」）

保存するファイル名：`base/face_boy_black.png`　／　添付：`base/base_boy.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（男の子）の顔のパーツ（目と、入れるならまゆ・ほっぺ）だけを描いてください。目の色は #1f1a1a。
顔は目が主役：縦長の点の目（2×3 マスくらい。色は指定の目の色、ペットは焦げ茶）に白い光を 1 マス。口と鼻は描かない（目で表情を伝える）。まゆ（1 マスの細い線）とほっぺの薄い赤み（1〜2 マス）は、かわいく見えるなら入れてよい。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 目（男の子・目「あお」）

保存するファイル名：`base/face_boy_blue.png`　／　添付：`base/base_boy.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（男の子）の顔のパーツ（目と、入れるならまゆ・ほっぺ）だけを描いてください。目の色は #2a6fb0。
顔は目が主役：縦長の点の目（2×3 マスくらい。色は指定の目の色、ペットは焦げ茶）に白い光を 1 マス。口と鼻は描かない（目で表情を伝える）。まゆ（1 マスの細い線）とほっぺの薄い赤み（1〜2 マス）は、かわいく見えるなら入れてよい。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 目（男の子・目「みどり」）

保存するファイル名：`base/face_boy_green.png`　／　添付：`base/base_boy.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（男の子）の顔のパーツ（目と、入れるならまゆ・ほっぺ）だけを描いてください。目の色は #2e7031。
顔は目が主役：縦長の点の目（2×3 マスくらい。色は指定の目の色、ペットは焦げ茶）に白い光を 1 マス。口と鼻は描かない（目で表情を伝える）。まゆ（1 マスの細い線）とほっぺの薄い赤み（1〜2 マス）は、かわいく見えるなら入れてよい。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・前（男の子・ショート・くろ）

保存するファイル名：`base/hair_boy_short_black_front.png`　／　添付：`base/base_boy.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（男の子）にかぶせる髪（顔より手前の部分）だけを描いてください。男の子らしいショート（耳が少し見える）。色は #2f2a33、影は #1c181f。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・前（男の子・ショート・ちゃいろ）

保存するファイル名：`base/hair_boy_short_brown_front.png`　／　添付：`base/base_boy.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（男の子）にかぶせる髪（顔より手前の部分）だけを描いてください。男の子らしいショート（耳が少し見える）。色は #7a4a2a、影は #55321b。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・前（男の子・ショート・みかん）

保存するファイル名：`base/hair_boy_short_mikan_front.png`　／　添付：`base/base_boy.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（男の子）にかぶせる髪（顔より手前の部分）だけを描いてください。男の子らしいショート（耳が少し見える）。色は #f39800、影は #c46f00。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・前（男の子・ショート・きんいろ）

保存するファイル名：`base/hair_boy_short_blonde_front.png`　／　添付：`base/base_boy.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（男の子）にかぶせる髪（顔より手前の部分）だけを描いてください。男の子らしいショート（耳が少し見える）。色は #e9c46a、影は #c9a043。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・前（男の子・ショート・うみいろ）

保存するファイル名：`base/hair_boy_short_seto_front.png`　／　添付：`base/base_boy.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（男の子）にかぶせる髪（顔より手前の部分）だけを描いてください。男の子らしいショート（耳が少し見える）。色は #4cc3d9、影は #2a8fa3。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・前（男の子・ショート・さくら）

保存するファイル名：`base/hair_boy_short_pink_front.png`　／　添付：`base/base_boy.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（男の子）にかぶせる髪（顔より手前の部分）だけを描いてください。男の子らしいショート（耳が少し見える）。色は #f4a3c0、影は #d77a9b。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・前（男の子・ボブ・くろ）

保存するファイル名：`base/hair_boy_bob_black_front.png`　／　添付：`base/base_boy.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（男の子）にかぶせる髪（顔より手前の部分）だけを描いてください。男の子らしいボブ（あご下くらい）。色は #2f2a33、影は #1c181f。後ろ髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・後ろ（男の子・ボブ・くろ）

保存するファイル名：`base/hair_boy_bob_black_back.png`　／　添付：`base/base_boy.png`、`base/hair_boy_bob_black_front.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（男の子）の後ろに見える後ろ髪だけを描いてください。添付の「髪・前」とつながる形・色（#2f2a33、影 #1c181f）。前髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・前（男の子・ボブ・ちゃいろ）

保存するファイル名：`base/hair_boy_bob_brown_front.png`　／　添付：`base/base_boy.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（男の子）にかぶせる髪（顔より手前の部分）だけを描いてください。男の子らしいボブ（あご下くらい）。色は #7a4a2a、影は #55321b。後ろ髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・後ろ（男の子・ボブ・ちゃいろ）

保存するファイル名：`base/hair_boy_bob_brown_back.png`　／　添付：`base/base_boy.png`、`base/hair_boy_bob_brown_front.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（男の子）の後ろに見える後ろ髪だけを描いてください。添付の「髪・前」とつながる形・色（#7a4a2a、影 #55321b）。前髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・前（男の子・ボブ・みかん）

保存するファイル名：`base/hair_boy_bob_mikan_front.png`　／　添付：`base/base_boy.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（男の子）にかぶせる髪（顔より手前の部分）だけを描いてください。男の子らしいボブ（あご下くらい）。色は #f39800、影は #c46f00。後ろ髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・後ろ（男の子・ボブ・みかん）

保存するファイル名：`base/hair_boy_bob_mikan_back.png`　／　添付：`base/base_boy.png`、`base/hair_boy_bob_mikan_front.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（男の子）の後ろに見える後ろ髪だけを描いてください。添付の「髪・前」とつながる形・色（#f39800、影 #c46f00）。前髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・前（男の子・ボブ・きんいろ）

保存するファイル名：`base/hair_boy_bob_blonde_front.png`　／　添付：`base/base_boy.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（男の子）にかぶせる髪（顔より手前の部分）だけを描いてください。男の子らしいボブ（あご下くらい）。色は #e9c46a、影は #c9a043。後ろ髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・後ろ（男の子・ボブ・きんいろ）

保存するファイル名：`base/hair_boy_bob_blonde_back.png`　／　添付：`base/base_boy.png`、`base/hair_boy_bob_blonde_front.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（男の子）の後ろに見える後ろ髪だけを描いてください。添付の「髪・前」とつながる形・色（#e9c46a、影 #c9a043）。前髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・前（男の子・ボブ・うみいろ）

保存するファイル名：`base/hair_boy_bob_seto_front.png`　／　添付：`base/base_boy.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（男の子）にかぶせる髪（顔より手前の部分）だけを描いてください。男の子らしいボブ（あご下くらい）。色は #4cc3d9、影は #2a8fa3。後ろ髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・後ろ（男の子・ボブ・うみいろ）

保存するファイル名：`base/hair_boy_bob_seto_back.png`　／　添付：`base/base_boy.png`、`base/hair_boy_bob_seto_front.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（男の子）の後ろに見える後ろ髪だけを描いてください。添付の「髪・前」とつながる形・色（#4cc3d9、影 #2a8fa3）。前髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・前（男の子・ボブ・さくら）

保存するファイル名：`base/hair_boy_bob_pink_front.png`　／　添付：`base/base_boy.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（男の子）にかぶせる髪（顔より手前の部分）だけを描いてください。男の子らしいボブ（あご下くらい）。色は #f4a3c0、影は #d77a9b。後ろ髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・後ろ（男の子・ボブ・さくら）

保存するファイル名：`base/hair_boy_bob_pink_back.png`　／　添付：`base/base_boy.png`、`base/hair_boy_bob_pink_front.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（男の子）の後ろに見える後ろ髪だけを描いてください。添付の「髪・前」とつながる形・色（#f4a3c0、影 #d77a9b）。前髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・前（男の子・ロング・くろ）

保存するファイル名：`base/hair_boy_long_black_front.png`　／　添付：`base/base_boy.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（男の子）にかぶせる髪（顔より手前の部分）だけを描いてください。男の子らしいロング（胸のあたりまで。後ろで1つに結んでもよい）。色は #2f2a33、影は #1c181f。後ろ髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・後ろ（男の子・ロング・くろ）

保存するファイル名：`base/hair_boy_long_black_back.png`　／　添付：`base/base_boy.png`、`base/hair_boy_long_black_front.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（男の子）の後ろに見える後ろ髪だけを描いてください。添付の「髪・前」とつながる形・色（#2f2a33、影 #1c181f）。前髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・前（男の子・ロング・ちゃいろ）

保存するファイル名：`base/hair_boy_long_brown_front.png`　／　添付：`base/base_boy.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（男の子）にかぶせる髪（顔より手前の部分）だけを描いてください。男の子らしいロング（胸のあたりまで。後ろで1つに結んでもよい）。色は #7a4a2a、影は #55321b。後ろ髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・後ろ（男の子・ロング・ちゃいろ）

保存するファイル名：`base/hair_boy_long_brown_back.png`　／　添付：`base/base_boy.png`、`base/hair_boy_long_brown_front.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（男の子）の後ろに見える後ろ髪だけを描いてください。添付の「髪・前」とつながる形・色（#7a4a2a、影 #55321b）。前髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・前（男の子・ロング・みかん）

保存するファイル名：`base/hair_boy_long_mikan_front.png`　／　添付：`base/base_boy.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（男の子）にかぶせる髪（顔より手前の部分）だけを描いてください。男の子らしいロング（胸のあたりまで。後ろで1つに結んでもよい）。色は #f39800、影は #c46f00。後ろ髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・後ろ（男の子・ロング・みかん）

保存するファイル名：`base/hair_boy_long_mikan_back.png`　／　添付：`base/base_boy.png`、`base/hair_boy_long_mikan_front.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（男の子）の後ろに見える後ろ髪だけを描いてください。添付の「髪・前」とつながる形・色（#f39800、影 #c46f00）。前髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・前（男の子・ロング・きんいろ）

保存するファイル名：`base/hair_boy_long_blonde_front.png`　／　添付：`base/base_boy.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（男の子）にかぶせる髪（顔より手前の部分）だけを描いてください。男の子らしいロング（胸のあたりまで。後ろで1つに結んでもよい）。色は #e9c46a、影は #c9a043。後ろ髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・後ろ（男の子・ロング・きんいろ）

保存するファイル名：`base/hair_boy_long_blonde_back.png`　／　添付：`base/base_boy.png`、`base/hair_boy_long_blonde_front.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（男の子）の後ろに見える後ろ髪だけを描いてください。添付の「髪・前」とつながる形・色（#e9c46a、影 #c9a043）。前髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・前（男の子・ロング・うみいろ）

保存するファイル名：`base/hair_boy_long_seto_front.png`　／　添付：`base/base_boy.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（男の子）にかぶせる髪（顔より手前の部分）だけを描いてください。男の子らしいロング（胸のあたりまで。後ろで1つに結んでもよい）。色は #4cc3d9、影は #2a8fa3。後ろ髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・後ろ（男の子・ロング・うみいろ）

保存するファイル名：`base/hair_boy_long_seto_back.png`　／　添付：`base/base_boy.png`、`base/hair_boy_long_seto_front.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（男の子）の後ろに見える後ろ髪だけを描いてください。添付の「髪・前」とつながる形・色（#4cc3d9、影 #2a8fa3）。前髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・前（男の子・ロング・さくら）

保存するファイル名：`base/hair_boy_long_pink_front.png`　／　添付：`base/base_boy.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（男の子）にかぶせる髪（顔より手前の部分）だけを描いてください。男の子らしいロング（胸のあたりまで。後ろで1つに結んでもよい）。色は #f4a3c0、影は #d77a9b。後ろ髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・後ろ（男の子・ロング・さくら）

保存するファイル名：`base/hair_boy_long_pink_back.png`　／　添付：`base/base_boy.png`、`base/hair_boy_long_pink_front.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（男の子）の後ろに見える後ろ髪だけを描いてください。添付の「髪・前」とつながる形・色（#f4a3c0、影 #d77a9b）。前髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 体（女の子・肌「あかるい」）

保存するファイル名：`base/body_girl_light.png`　／　添付：`base/base_girl.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（女の子）から、髪と顔のパーツ（目・まゆ・ほっぺ）を消した「体だけ」を描いてください。肌の色は #ffe0c4。白いインナーと耳は残す。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 体（女の子・肌「ふつう」）

保存するファイル名：`base/body_girl_medium.png`　／　添付：`base/base_girl.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（女の子）から、髪と顔のパーツ（目・まゆ・ほっぺ）を消した「体だけ」を描いてください。肌の色は #f4c48f。白いインナーと耳は残す。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 体（女の子・肌「こんがり」）

保存するファイル名：`base/body_girl_tan.png`　／　添付：`base/base_girl.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（女の子）から、髪と顔のパーツ（目・まゆ・ほっぺ）を消した「体だけ」を描いてください。肌の色は #c98a55。白いインナーと耳は残す。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 体（女の子・肌「こい」）

保存するファイル名：`base/body_girl_deep.png`　／　添付：`base/base_girl.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（女の子）から、髪と顔のパーツ（目・まゆ・ほっぺ）を消した「体だけ」を描いてください。肌の色は #8d5a3b。白いインナーと耳は残す。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 目（女の子・目「ちゃいろ」）

保存するファイル名：`base/face_girl_brown.png`　／　添付：`base/base_girl.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（女の子）の顔のパーツ（目と、入れるならまゆ・ほっぺ）だけを描いてください。目の色は #5a3520。1 マスのまつげを付ける。
顔は目が主役：縦長の点の目（2×3 マスくらい。色は指定の目の色、ペットは焦げ茶）に白い光を 1 マス。口と鼻は描かない（目で表情を伝える）。まゆ（1 マスの細い線）とほっぺの薄い赤み（1〜2 マス）は、かわいく見えるなら入れてよい。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 目（女の子・目「くろ」）

保存するファイル名：`base/face_girl_black.png`　／　添付：`base/base_girl.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（女の子）の顔のパーツ（目と、入れるならまゆ・ほっぺ）だけを描いてください。目の色は #1f1a1a。1 マスのまつげを付ける。
顔は目が主役：縦長の点の目（2×3 マスくらい。色は指定の目の色、ペットは焦げ茶）に白い光を 1 マス。口と鼻は描かない（目で表情を伝える）。まゆ（1 マスの細い線）とほっぺの薄い赤み（1〜2 マス）は、かわいく見えるなら入れてよい。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 目（女の子・目「あお」）

保存するファイル名：`base/face_girl_blue.png`　／　添付：`base/base_girl.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（女の子）の顔のパーツ（目と、入れるならまゆ・ほっぺ）だけを描いてください。目の色は #2a6fb0。1 マスのまつげを付ける。
顔は目が主役：縦長の点の目（2×3 マスくらい。色は指定の目の色、ペットは焦げ茶）に白い光を 1 マス。口と鼻は描かない（目で表情を伝える）。まゆ（1 マスの細い線）とほっぺの薄い赤み（1〜2 マス）は、かわいく見えるなら入れてよい。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 目（女の子・目「みどり」）

保存するファイル名：`base/face_girl_green.png`　／　添付：`base/base_girl.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（女の子）の顔のパーツ（目と、入れるならまゆ・ほっぺ）だけを描いてください。目の色は #2e7031。1 マスのまつげを付ける。
顔は目が主役：縦長の点の目（2×3 マスくらい。色は指定の目の色、ペットは焦げ茶）に白い光を 1 マス。口と鼻は描かない（目で表情を伝える）。まゆ（1 マスの細い線）とほっぺの薄い赤み（1〜2 マス）は、かわいく見えるなら入れてよい。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・前（女の子・ショート・くろ）

保存するファイル名：`base/hair_girl_short_black_front.png`　／　添付：`base/base_girl.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（女の子）にかぶせる髪（顔より手前の部分）だけを描いてください。女の子らしいショート（耳が少し見える）。色は #2f2a33、影は #1c181f。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・前（女の子・ショート・ちゃいろ）

保存するファイル名：`base/hair_girl_short_brown_front.png`　／　添付：`base/base_girl.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（女の子）にかぶせる髪（顔より手前の部分）だけを描いてください。女の子らしいショート（耳が少し見える）。色は #7a4a2a、影は #55321b。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・前（女の子・ショート・みかん）

保存するファイル名：`base/hair_girl_short_mikan_front.png`　／　添付：`base/base_girl.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（女の子）にかぶせる髪（顔より手前の部分）だけを描いてください。女の子らしいショート（耳が少し見える）。色は #f39800、影は #c46f00。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・前（女の子・ショート・きんいろ）

保存するファイル名：`base/hair_girl_short_blonde_front.png`　／　添付：`base/base_girl.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（女の子）にかぶせる髪（顔より手前の部分）だけを描いてください。女の子らしいショート（耳が少し見える）。色は #e9c46a、影は #c9a043。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・前（女の子・ショート・うみいろ）

保存するファイル名：`base/hair_girl_short_seto_front.png`　／　添付：`base/base_girl.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（女の子）にかぶせる髪（顔より手前の部分）だけを描いてください。女の子らしいショート（耳が少し見える）。色は #4cc3d9、影は #2a8fa3。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・前（女の子・ショート・さくら）

保存するファイル名：`base/hair_girl_short_pink_front.png`　／　添付：`base/base_girl.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（女の子）にかぶせる髪（顔より手前の部分）だけを描いてください。女の子らしいショート（耳が少し見える）。色は #f4a3c0、影は #d77a9b。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・前（女の子・ボブ・くろ）

保存するファイル名：`base/hair_girl_bob_black_front.png`　／　添付：`base/base_girl.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（女の子）にかぶせる髪（顔より手前の部分）だけを描いてください。女の子らしいボブ（あご下くらい）。色は #2f2a33、影は #1c181f。後ろ髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・後ろ（女の子・ボブ・くろ）

保存するファイル名：`base/hair_girl_bob_black_back.png`　／　添付：`base/base_girl.png`、`base/hair_girl_bob_black_front.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（女の子）の後ろに見える後ろ髪だけを描いてください。添付の「髪・前」とつながる形・色（#2f2a33、影 #1c181f）。前髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・前（女の子・ボブ・ちゃいろ）

保存するファイル名：`base/hair_girl_bob_brown_front.png`　／　添付：`base/base_girl.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（女の子）にかぶせる髪（顔より手前の部分）だけを描いてください。女の子らしいボブ（あご下くらい）。色は #7a4a2a、影は #55321b。後ろ髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・後ろ（女の子・ボブ・ちゃいろ）

保存するファイル名：`base/hair_girl_bob_brown_back.png`　／　添付：`base/base_girl.png`、`base/hair_girl_bob_brown_front.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（女の子）の後ろに見える後ろ髪だけを描いてください。添付の「髪・前」とつながる形・色（#7a4a2a、影 #55321b）。前髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・前（女の子・ボブ・みかん）

保存するファイル名：`base/hair_girl_bob_mikan_front.png`　／　添付：`base/base_girl.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（女の子）にかぶせる髪（顔より手前の部分）だけを描いてください。女の子らしいボブ（あご下くらい）。色は #f39800、影は #c46f00。後ろ髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・後ろ（女の子・ボブ・みかん）

保存するファイル名：`base/hair_girl_bob_mikan_back.png`　／　添付：`base/base_girl.png`、`base/hair_girl_bob_mikan_front.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（女の子）の後ろに見える後ろ髪だけを描いてください。添付の「髪・前」とつながる形・色（#f39800、影 #c46f00）。前髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・前（女の子・ボブ・きんいろ）

保存するファイル名：`base/hair_girl_bob_blonde_front.png`　／　添付：`base/base_girl.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（女の子）にかぶせる髪（顔より手前の部分）だけを描いてください。女の子らしいボブ（あご下くらい）。色は #e9c46a、影は #c9a043。後ろ髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・後ろ（女の子・ボブ・きんいろ）

保存するファイル名：`base/hair_girl_bob_blonde_back.png`　／　添付：`base/base_girl.png`、`base/hair_girl_bob_blonde_front.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（女の子）の後ろに見える後ろ髪だけを描いてください。添付の「髪・前」とつながる形・色（#e9c46a、影 #c9a043）。前髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・前（女の子・ボブ・うみいろ）

保存するファイル名：`base/hair_girl_bob_seto_front.png`　／　添付：`base/base_girl.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（女の子）にかぶせる髪（顔より手前の部分）だけを描いてください。女の子らしいボブ（あご下くらい）。色は #4cc3d9、影は #2a8fa3。後ろ髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・後ろ（女の子・ボブ・うみいろ）

保存するファイル名：`base/hair_girl_bob_seto_back.png`　／　添付：`base/base_girl.png`、`base/hair_girl_bob_seto_front.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（女の子）の後ろに見える後ろ髪だけを描いてください。添付の「髪・前」とつながる形・色（#4cc3d9、影 #2a8fa3）。前髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・前（女の子・ボブ・さくら）

保存するファイル名：`base/hair_girl_bob_pink_front.png`　／　添付：`base/base_girl.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（女の子）にかぶせる髪（顔より手前の部分）だけを描いてください。女の子らしいボブ（あご下くらい）。色は #f4a3c0、影は #d77a9b。後ろ髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・後ろ（女の子・ボブ・さくら）

保存するファイル名：`base/hair_girl_bob_pink_back.png`　／　添付：`base/base_girl.png`、`base/hair_girl_bob_pink_front.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（女の子）の後ろに見える後ろ髪だけを描いてください。添付の「髪・前」とつながる形・色（#f4a3c0、影 #d77a9b）。前髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・前（女の子・ロング・くろ）

保存するファイル名：`base/hair_girl_long_black_front.png`　／　添付：`base/base_girl.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（女の子）にかぶせる髪（顔より手前の部分）だけを描いてください。女の子らしいロング（胸のあたりまで）。色は #2f2a33、影は #1c181f。後ろ髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・後ろ（女の子・ロング・くろ）

保存するファイル名：`base/hair_girl_long_black_back.png`　／　添付：`base/base_girl.png`、`base/hair_girl_long_black_front.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（女の子）の後ろに見える後ろ髪だけを描いてください。添付の「髪・前」とつながる形・色（#2f2a33、影 #1c181f）。前髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・前（女の子・ロング・ちゃいろ）

保存するファイル名：`base/hair_girl_long_brown_front.png`　／　添付：`base/base_girl.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（女の子）にかぶせる髪（顔より手前の部分）だけを描いてください。女の子らしいロング（胸のあたりまで）。色は #7a4a2a、影は #55321b。後ろ髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・後ろ（女の子・ロング・ちゃいろ）

保存するファイル名：`base/hair_girl_long_brown_back.png`　／　添付：`base/base_girl.png`、`base/hair_girl_long_brown_front.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（女の子）の後ろに見える後ろ髪だけを描いてください。添付の「髪・前」とつながる形・色（#7a4a2a、影 #55321b）。前髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・前（女の子・ロング・みかん）

保存するファイル名：`base/hair_girl_long_mikan_front.png`　／　添付：`base/base_girl.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（女の子）にかぶせる髪（顔より手前の部分）だけを描いてください。女の子らしいロング（胸のあたりまで）。色は #f39800、影は #c46f00。後ろ髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・後ろ（女の子・ロング・みかん）

保存するファイル名：`base/hair_girl_long_mikan_back.png`　／　添付：`base/base_girl.png`、`base/hair_girl_long_mikan_front.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（女の子）の後ろに見える後ろ髪だけを描いてください。添付の「髪・前」とつながる形・色（#f39800、影 #c46f00）。前髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・前（女の子・ロング・きんいろ）

保存するファイル名：`base/hair_girl_long_blonde_front.png`　／　添付：`base/base_girl.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（女の子）にかぶせる髪（顔より手前の部分）だけを描いてください。女の子らしいロング（胸のあたりまで）。色は #e9c46a、影は #c9a043。後ろ髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・後ろ（女の子・ロング・きんいろ）

保存するファイル名：`base/hair_girl_long_blonde_back.png`　／　添付：`base/base_girl.png`、`base/hair_girl_long_blonde_front.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（女の子）の後ろに見える後ろ髪だけを描いてください。添付の「髪・前」とつながる形・色（#e9c46a、影 #c9a043）。前髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・前（女の子・ロング・うみいろ）

保存するファイル名：`base/hair_girl_long_seto_front.png`　／　添付：`base/base_girl.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（女の子）にかぶせる髪（顔より手前の部分）だけを描いてください。女の子らしいロング（胸のあたりまで）。色は #4cc3d9、影は #2a8fa3。後ろ髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・後ろ（女の子・ロング・うみいろ）

保存するファイル名：`base/hair_girl_long_seto_back.png`　／　添付：`base/base_girl.png`、`base/hair_girl_long_seto_front.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（女の子）の後ろに見える後ろ髪だけを描いてください。添付の「髪・前」とつながる形・色（#4cc3d9、影 #2a8fa3）。前髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・前（女の子・ロング・さくら）

保存するファイル名：`base/hair_girl_long_pink_front.png`　／　添付：`base/base_girl.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（女の子）にかぶせる髪（顔より手前の部分）だけを描いてください。女の子らしいロング（胸のあたりまで）。色は #f4a3c0、影は #d77a9b。後ろ髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```

## 髪・後ろ（女の子・ロング・さくら）

保存するファイル名：`base/hair_girl_long_pink_back.png`　／　添付：`base/base_girl.png`、`base/hair_girl_long_pink_front.png`

```text
【ドット絵（ピクセルアート）で描く。ふつうのイラスト・アニメ塗り・3D は不可】
Retro 16-bit SNES-era RPG overworld sprite (like classic Zelda: A Link to the Past or Dragon Quest on SNES), 2D pixel art. Original character. Hard square pixels, flat colors, no anti-aliasing, no gradients, no blur.
画風：スーパーファミコンの「ゼルダの伝説 神々のトライフォース」や「ドラゴンクエスト」で、フィールドを歩くキャラのような 2D ドット絵（雰囲気だけ。既存のキャラには似せず、オリジナルにする）。頭身はいまのキャラと同じ（頭と体がほぼ同じ高さの約 2 頭身）、正面向き。
添付の基準の体（女の子）の後ろに見える後ろ髪だけを描いてください。添付の「髪・前」とつながる形・色（#f4a3c0、影 #d77a9b）。前髪は描かない。
描き方：横 64 × 縦 96 マスの方眼に、1 マス 16px の正方形でベタ塗り。影は 1 段、ふちどりは 1 マスの焦げ茶（#3d2b1f）、色は 16 色くらいまで。文字・ロゴは入れない。
大きさ：1024×1536、背景は透明の PNG。添付の基準の体とマス目までぴったり重なる位置・大きさにし、頼んだものだけを描く（ほかは透明）。
```
