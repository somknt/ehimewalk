# 中・大スポット候補の座標の決め方

`docs/spot-research/raw/*.json` の各候補に、**OpenStreetMap（OSM）にある地物の座標だけ**を使って、スポットの地点とチェックイン地点を決めるルールです。
結果は `docs/spot-research/coords/<raw と同じファイル名>` に JSON の配列で書きます。

## 使う道具（ネットワークには接続しない）

```
node frontend/scripts/spots/find-osm.mjs "<名前の正規表現>" [市町名] [--near=緯度,経度,半径m]
```

- 保存済みの OSM データ（約 6,500 件の名前付き地物）から名前で探し、`OSMのID 名前 市町 緯度,経度 種類 距離` を出す
- 市町は OSM の行政区域から判定した値。候補の市町と違えば、それも記録する
- `--near` で、見つけた地物のまわりにある別の地物（駐車場の近くの案内所など）を探せる。例：`--near=33.845,132.765,400`
- 例：`node frontend/scripts/spots/find-osm.mjs "下灘" 伊予市`、`node frontend/scripts/spots/find-osm.mjs "ロープウェイ|東雲" 松山市`

## 絶対に守ること

1. **座標を作らない。** 緯度・経度は find-osm.mjs が出した値をそのまま写す。推測・計算・丸めはしない。
2. 見つからなければ `null` にし、`confidence` を `none` にする。
3. ほかのファイルは変更しない。

## 1 件ごとの形式

```json
{
  "candidateName": "raw の candidateName と同じ",
  "municipality": "raw の municipality と同じ",
  "spot": { "osmId": "node/123", "name": "OSM の名前", "lat": 33.1, "lon": 132.1, "osmMunicipality": "OSM で判定した市町" },
  "checkin": { "osmId": "node/456", "name": "OSM の名前", "lat": 33.1, "lon": 132.1, "osmMunicipality": "…", "basis": "checkinPointNote のどの地点に当たるか" },
  "checkinToSpotM": 120,
  "confidence": "high / medium / low / none",
  "note": "判断の理由・迷った点・現地確認が必要な点"
}
```

- `spot`：その観光地そのものを表す地物（城・博物館・神社・公園など）。見つからなければ `null`
- `checkin`：raw の `checkinPointNote` に書かれた安全な地点に当たる地物（入口の施設、駐車場の脇の案内所、ロープウェイの駅、道の駅など）
  - 施設の建物そのものが安全な地点（入口前）なら、`spot` と同じ地物でよい（`basis` に「施設の地物＝入口付近」と書く）
  - 山頂・崖・橋の上・線路・水際・岸壁・畑の中などの地物は `checkin` にしない
  - しまなみ海道・四国カルストのような広い観光地は、`checkinPointNote` の代表地点（施設）を使う
  - 四国カルストのように県境にまたがるものは、`osmMunicipality` が愛媛県の市町になる地点だけを使う
- `checkinToSpotM`：`--near` の出力の距離（分からなければ null）
- `confidence`
  - `high`：名前がはっきり一致し、市町も合い、チェックイン地点が `checkinPointNote` に合う
  - `medium`：名前は一致するが、同名の別地物がある・チェックイン地点が施設の中心で入口かどうか分からない、など
  - `low`：似た名前の地物しかない、場所が離れている、など
  - `none`：見つからない
- raw の `status` が `excluded` の候補も、記録だけはする（`note` に「除外」と書く）
