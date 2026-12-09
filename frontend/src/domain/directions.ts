// 「Google マップで道案内」の URL と文言（画面の部品と地図の吹き出しで共通）。
// - 渡すのは行き先の位置だけ。出発地は入れない（アプリから現在地を外に送らない。Google マップがその場の現在地を使う）
// - API キーは不要（Google マップの URL の形式：https://developers.google.com/maps/documentation/urls/get-started）
import type { LatLng } from './geo'
import { googleMapsWalkingUrl } from './questPlanner'

export const DIRECTIONS_LABEL = 'Googleマップで道案内'

/** 行き先までの徒歩の道案内の URL（出発地は入れない） */
export function directionsUrl(destination: LatLng): string {
  return googleMapsWalkingUrl(null, [destination]) as string
}

/** 読み上げ用の説明（どこまでの道案内か、外のアプリが開くこと） */
export function directionsAriaLabel(name: string): string {
  return `${name}までの道案内を、Googleマップ（外部のアプリ）で開く`
}
