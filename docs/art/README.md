# EhimeWalk ドット絵のスプライトシート（GPT に送るプロンプト）

1 回の依頼で、1536×1024 の 1 枚に 8 マスぶん（横 4 × 縦 2）を描いてもらい、あとでプログラムで 1 枚ずつに切り抜きます。全部で 46 シート・323 枚です。

画風：スーパーファミコンのゼルダ・ドラクエのフィールドのキャラ風（オリジナル）。頭身はいまのキャラのまま、点を 2 倍細かくして質を上げます。口と鼻は描きません。

## ファイル（この順に）

| ファイル | 中身 | シート |
|---|---|---|
| [1-character.md](1-character.md) | キャラクター（基準のキャラ・体・顔） | 01・02・03 |
| [2-hair.md](2-hair.md) | 髪 | 04・05・06・07・08・09・10・11 |
| [3-equipment.md](3-equipment.md) | 装備（初期装備・ガチャ） | 12・13・14・15 |
| [4-spot-tops.md](4-spot-tops.md) | 現地の限定装備：上半身の服 | 16・17・18・19・20・21・22・23・24・25・26 |
| [5-spot-heads.md](5-spot-heads.md) | 現地の限定装備：頭にかぶるもの | 27・28・29・30・31 |
| [6-spot-accessories.md](6-spot-accessories.md) | 現地の限定装備：アクセサリー・マント・靴 | 32・33・34・35・36・37・38 |
| [7-pets-backgrounds.md](7-pets-backgrounds.md) | ペットと背景 | 39・40 |
| [8-ehime-equipment.md](8-ehime-equipment.md) | 追加：愛媛のガチャ装備（服・靴・頭・アクセサリー） | 41・42・43 |
| [9-ehime-food.md](9-ehime-food.md) | 追加：食べ物（右手に持つ） | 44 |
| [10-ehime-pets-backgrounds.md](10-ehime-pets-backgrounds.md) | 追加：愛媛のペットと背景 | 45・46 |

## 使い方

1. プロンプトを 1 つコピーし、「添付」の画像といっしょに送る。添付の `guides/sheet_NN.png` は型紙（マスの区切りと、キャラの位置）。
2. できたシートを `docs/art/sheets/sheet_NN.png` に保存する。
3. 最初は `sheet_01`（基準のキャラ 2 体）。気に入るまで作り直してから次へ（2 枚目以降は、これを添付して画風をそろえます）。
4. 切り抜き：`frontend` で `npx jiti scripts/art/cut-sprite-sheets.ts` を実行すると、マゼンタを透明にして `frontend/public/art/` に 1 枚ずつ書き出します（保存したシートだけ）。
5. アプリに入れる（装備・ペット・背景。sheet_12〜46）：`frontend` で `npx jiti scripts/art/import-items.ts` を実行すると、マスの絵のはしを測って、体のその部分（袖の幅を肩に、腰の幅を腰に、靴は左右の足に、帽子のつばを額に、など）に合わせて置き、`frontend/public/art/item/`・`pet/`・`bg/` と `src/data/generated/itemArt.ts` を作り直します。絵のある装備は新しい絵で、まだない装備はいままでのドット絵で描きます。
   - `--preview <フォルダ>` をつけると、基準の体に 1 つずつ着せた見本（`p_<部分>_<性別>.png`）も書き出します。`--hair boy_bob girl_long` で髪形も変えられます。`--only head,shoes` でその部分だけ、`--legs` で下の服 × 靴の足もと（`legs_<性別>.png`）、`--outfits` で全部の部分を着せた組み合わせ（`outfits_<性別>.png`）。重ねる順はアプリと同じ（靴 → 下の服 → 上の服 → 前髪 → 頭 → アクセサリー → 食べ物。靴の上は下の服のすそに入る）。
   - 置き方が合わないアイテムは、`import-items.ts` の `HEAD`・`ACCESSORY` に、アイテムごとの置き方を足します。
   - 01〜11 は入れません（キャラは `import-art.ts`）。食べ物（44）は右手に持つ絵になります。
   - 背景がマゼンタのままのシート（Gemini で作った sheet_44 など）は、マゼンタを透明にしてから測ります。大きさが 1536×1024 でなくても、横 4 × 縦 2 に等分します。

ドット絵にならなかったら、同じ会話でこれを送る：

```text
ドット絵のスプライトシートになっていません。1536×1024 を横 4 × 縦 2 マスに分け、背景はマゼンタ #FF00FF、四角い点（1 点 8px）のベタ塗りで描き直して。位置は型紙に合わせて。Redo as a true pixel art sprite sheet, no anti-aliasing.
```
