// 地図の見た目（MapLibre の style）。OpenFreeMap の「Liberty」をもとに、ここで手を加える。
// https://openfreemap.org/ （OpenStreetMap のデータを毎週更新。API キー不要・無料）
// 色・表示する物を変えるときは japaneseLabels のように、読み込んだ style を書き換える関数をここに足す。
import type { ExpressionSpecification, StyleSpecification } from 'maplibre-gl'

export const MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty'

/** 地名：日本語の名前があればそれ、なければ元の名前（日本の地図データの name はふつう日本語） */
export const JAPANESE_NAME: ExpressionSpecification = ['coalesce', ['get', 'name:ja'], ['get', 'name']]

/** 名前を表す属性（道路の番号 ref などは対象外） */
const NAME_FIELD = /"(name|name:[a-z_]+|name_[a-z]+)"/

/**
 * 文字のレイヤーを、日本語の地名にする。
 * Liberty は「ローマ字＋現地の文字」（例：Matsuyama 松山）で表示するため、日本語だけにして読みやすくする
 */
export function japaneseLabels(style: StyleSpecification): StyleSpecification {
  return {
    ...style,
    layers: style.layers.map((layer) => {
      if (layer.type !== 'symbol') return layer
      const field = layer.layout?.['text-field']
      if (field === undefined || !NAME_FIELD.test(JSON.stringify(field))) return layer
      return { ...layer, layout: { ...layer.layout, 'text-field': JAPANESE_NAME } }
    }),
  }
}
