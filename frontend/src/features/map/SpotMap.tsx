// 愛媛県の冒険マップ。地図は MapLibre GL JS で、OpenFreeMap のベクトル地図（OpenStreetMap のデータ。API キー不要）を表示する。
// - ベクトル地図なので、色・文字・表示する物を style（transformStyle）で変えられる。地名は日本語を優先して出す
// - OpenFreeMap と OpenStreetMap の出典を、地図の右下に常に表示する（利用の条件）
// 現在地は、利用者が許可したときだけ、この地図を開いている間に取得して自分のキャラクターで表示する。
// 現在地は端末の外に送らず、保存もしない（チェックインのときだけ、判定のためにその時点の位置を送る）。
//
// スポットの出し方（.kiro/specs/ehime-spot-expansion/design.md 6 章）
// - 拡大率 10 まで：大スポットだけ / 11〜13：中・大 / 14 から：小スポットも
// - 近くに集まっているピンは、supercluster でまとめて数を出す（押すと拡大する）
// - 地図は 1 回だけ作り、ピンは表示範囲が変わるたびに描き直す（訪問やフィルターが変わっても地図は作り直さない）
//
// 拡大率について：MapLibre は 512px のタイルを基準にするため、同じ縮尺の拡大率が Leaflet（256px）より 1 小さい。
// この部品の外（props の onViewChange、spotObjects.ts の境目、supercluster）では、これまでと同じ 256px 基準の値を使い、
// MapLibre に渡すときだけ変換する（toMapZoom / appZoom）。
import * as maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
// 地図のデータを裏で処理する worker。MapLibre 6 では別のファイルなので、Vite が配置した場所を教える
import mapWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import Supercluster from 'supercluster'
import type { SmallSpot } from '../../api'
import { DIRECTIONS_LABEL, directionsAriaLabel, directionsUrl } from '../../domain/directions'
import { MIKAN_ART } from '../../components/icons'
import { pixelSvgString } from '../../components/pixelSvg'
import { getItem } from '../../data/items'
import { SPOTS } from '../../data/spots'
import { exchangePrice } from '../../domain/mikanPoints'
import { categoryLabel, spotCategory } from '../../domain/spotCategories'
import { distanceMeters } from '../../domain/geo'
import { REACH_RADIUS_M, shortDescription, TIER_MIKANS, TIER_STYLES, tierRewardText } from '../../domain/spotTiers'
import type { Character, SpotTier, TouristSpot, Visit } from '../../domain/types'
import { characterSvgString } from '../character/characterScene'
import type { ArrivalTarget } from '../smallSpots/arrival'
import { playSound } from '../sound/sound'
import { japaneseLabels, MAP_STYLE_URL } from './mapStyle'
import { MEDIUM_MIN_ZOOM, SMALL_SPOT_MIN_ZOOM, SHOP_OBJECT, SPOT_OBJECT_SIZE, spotObject } from './spotObjects'

maplibregl.setWorkerUrl(mapWorkerUrl)

/** 経度・緯度の順（MapLibre の並び） */
type LngLat = [number, number]

/** 愛媛県の中心付近 */
const EHIME_CENTER: LngLat = [132.77, 33.84]
/** 現在地がこの範囲（愛媛県のまわり）なら、現在地に地図を寄せる */
const EHIME_BOUNDS = { west: 131.9, south: 32.8, east: 133.8, north: 34.5 }
const inEhime = ([lng, lat]: LngLat) => lng >= EHIME_BOUNDS.west && lng <= EHIME_BOUNDS.east && lat >= EHIME_BOUNDS.south && lat <= EHIME_BOUNDS.north

/** これまで（256px 基準）の拡大率 → MapLibre の拡大率 */
const toMapZoom = (zoom: number) => zoom - 1
/** いまの拡大率を、これまで（256px 基準）の整数にする */
const appZoom = (m: maplibregl.Map) => Math.round(m.getZoom() + 1)
/** 拡大できる上限（256px 基準で 19。これまでと同じ） */
const MAX_ZOOM = 19

/** 日本語の地名を出すための、端末の文字（漢字・かなは地図のフォントを読み込まず、端末の文字で描く） */
const JAPANESE_FONTS = "'Hiragino Sans', 'Hiragino Kaku Gothic ProN', 'Noto Sans JP', 'Yu Gothic', Meiryo, sans-serif"

export interface MapPosition {
  latitude: number
  longitude: number
  accuracyM: number
}

const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c)

const TIER_SHORT: Record<SpotTier, string> = { large: '大', medium: '中', small: '小' }
const PIN_SIZE: Record<SpotTier, number> = { large: 48, medium: 36, small: 24 }

/** ピンの見た目。anchor は、地図上の点に合わせるピンの中の位置（左上から） */
interface PinIcon {
  html: string
  width: number
  height: number
  anchor: [number, number]
  /** 情報の吹き出しを出す位置（地図上の点からの上方向の距離） */
  popupOffset?: number
}

/**
 * スポットのピン（ドット絵）。色だけでなく形でも見分けられるようにする
 * 大：濃いオレンジの枠の大きなピン＋みかん 3 個 / 中：黄色の枠のピン＋みかん 2 個 / 小：黄緑の枠の小さな丸＋みかん 1 個
 */
function spotIcon(spot: TouristSpot, visited: boolean, reachable = false): PinIcon {
  const tier = spot.tier
  const size = PIN_SIZE[tier]
  const artSize = Math.round(size * 0.68)
  const art = pixelSvgString(SPOT_OBJECT_SIZE, SPOT_OBJECT_SIZE, [spotObject(spot).layer], { width: artSize, height: artSize })
  const color = TIER_STYLES[tier].hex
  const mikan = tier === 'large' ? 16 : 14
  const mark = `<span style="position:absolute;left:50%;top:-${mikan - 3}px;transform:translateX(-50%)">${mikansHtml(tier, mikan)}</span>`
  const check = visited
    ? `<span style="position:absolute;bottom:8px;right:-6px;width:18px;height:18px;border-radius:50%;background:#4caf50;border:2px solid #3d2b1f;color:#fff;font-size:11px;font-weight:bold;display:flex;align-items:center;justify-content:center">✓</span>`
    : ''
  return {
    width: size,
    height: size + 12,
    anchor: [size / 2, size + 10],
    popupOffset: size + 8,
    html: `<div ${reachable ? 'class="spot-reach" ' : ''}style="position:relative;width:${size}px;height:${size + 12}px" aria-label="${TIER_SHORT[tier]}スポット${reachable ? '（タップでチェックイン）' : ''}">
      <div style="width:${size}px;height:${size}px;border-radius:${tier === 'large' ? '14px' : '50%'};background:${visited ? '#eef8ee' : '#fffdf6'};border:3px solid #3d2b1f;box-shadow:0 0 0 3px ${reachable ? REACH_COLOR : color},2px 3px 0 3px #3d2b1f;display:flex;align-items:center;justify-content:center">${art}</div>
      <div style="position:absolute;left:${size / 2 - 6}px;top:${size}px;width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-top:11px solid #3d2b1f"></div>
      ${mark}
      ${check}
      ${reachable ? tapBubble(-mikan - 18) : ''}
    </div>`,
  }
}

/** 円の中のスポットに出す「タップ！」の吹き出し */
function tapBubble(top: number): string {
  return `<span style="position:absolute;left:50%;top:${top}px;transform:translateX(-50%);white-space:nowrap;border-radius:9999px;border:2px solid #3d2b1f;background:${REACH_COLOR};color:#fff;font-size:10px;font-weight:bold;line-height:1;padding:2px 5px;text-shadow:1px 1px 0 #3d2b1f">タップ！</span>`
}

/** みかんを段階の数だけ並べた HTML（地図のピンとポップアップ用。小 1 個・中 2 個・大 3 個） */
function mikansHtml(tier: SpotTier, size: number): string {
  const one = pixelSvgString(8, 8, [MIKAN_ART], { width: size, height: size })
  return `<span style="display:inline-flex;align-items:center;filter:drop-shadow(1px 1px 0 #3d2b1f)" aria-hidden="true">${Array.from({ length: TIER_MIKANS[tier] }, (_, i) => `<span style="display:inline-flex;margin-left:${i === 0 ? 0 : -2}px">${one}</span>`).join('')}</span>`
}

/** 小スポットのピン（黄緑の枠の小さな丸・約 24px。右上にみかん 1 個）。受け取り待ちのお店は ✓ */
function smallSpotIcon(claimed: boolean, reachable = false): PinIcon {
  const art = pixelSvgString(SPOT_OBJECT_SIZE, SPOT_OBJECT_SIZE, [SHOP_OBJECT], { width: 14, height: 14 })
  return {
    width: 24,
    height: 24,
    anchor: [12, 12],
    popupOffset: 12,
    html: `<div ${reachable ? 'class="spot-reach" ' : ''}style="position:relative;width:24px;height:24px;border-radius:50%;background:${claimed ? '#eef8ee' : '#fffdf6'};border:2px solid #3d2b1f;box-shadow:0 0 0 3px ${reachable ? REACH_COLOR : TIER_STYLES.small.hex},1px 2px 0 3px #3d2b1f;display:flex;align-items:center;justify-content:center;color:#2e7d32;font-size:12px;font-weight:bold;opacity:${claimed ? 0.75 : 1}">${claimed ? '✓' : art}<span style="position:absolute;right:-6px;top:-7px">${mikansHtml('small', 11)}</span>${reachable ? tapBubble(-24) : ''}</div>`,
  }
}

/** まとめたピン（数を出す）。中に大スポットがあれば濃いオレンジ、中スポットがあれば黄色、小だけなら黄緑 */
function clusterIcon(count: number, tier: SpotTier): PinIcon {
  const size = count >= 50 ? 46 : count >= 10 ? 40 : 34
  return {
    width: size,
    height: size,
    anchor: [size / 2, size / 2],
    html: `<div style="width:${size}px;height:${size}px;border-radius:50%;background:${TIER_STYLES[tier].hex};border:3px solid #3d2b1f;box-shadow:0 0 0 3px #fff,2px 3px 0 3px #3d2b1f;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:bold;font-size:14px;text-shadow:1px 1px 0 #3d2b1f">${count}</div>`,
  }
}

/** タップしたスポットが回る時間（index.css の spot-spin と同じ） */
const SPIN_MS = 700
/** 自分のまわりの、チェックインできる円の色 */
const REACH_COLOR = '#f08c00'

/** 現在地を表す、自分のキャラクター（歩いているように揺れる） */
function walkerIcon(character: Character): PinIcon {
  const art = characterSvgString(character, { width: 36, height: 50 })
  return {
    width: 36,
    height: 58,
    anchor: [18, 56],
    html: `<div class="map-walker" style="position:relative;width:36px;height:58px">
      <div class="map-walker-body">${art}</div>
      <div style="position:absolute;left:6px;bottom:0;width:24px;height:7px;border-radius:50%;background:rgba(61,43,31,.35)"></div>
    </div>`,
  }
}

/**
 * ピンを作る。title は読み上げとマウスを重ねたときの名前。zIndex が大きいほど上に出す。
 * onActivate があれば、押したとき（クリック・Enter・スペース）に情報の吹き出しの代わりにそれを行う
 */
function createMarker(
  icon: PinIcon,
  at: LngLat,
  options: { title: string; zIndex?: number; interactive?: boolean; onActivate?: () => void },
): maplibregl.Marker {
  const element = document.createElement('div')
  element.innerHTML = icon.html
  element.title = options.title
  element.setAttribute('aria-label', options.title)
  if (options.interactive !== false) {
    element.setAttribute('role', 'button')
    element.style.cursor = 'pointer'
  }
  if (options.zIndex) element.style.zIndex = String(options.zIndex)
  // ピンの左上を、地図上の点から anchor だけずらした位置に置く（Leaflet の iconAnchor と同じ）
  const marker = new maplibregl.Marker({ element, anchor: 'top-left', offset: [-icon.anchor[0], -icon.anchor[1]] }).setLngLat(at)
  const { onActivate } = options
  if (onActivate) {
    element.tabIndex = 0
    element.addEventListener('click', (event) => {
      // 地図のクリック（開いている吹き出しを閉じる、など）にはしない
      event.stopPropagation()
      onActivate()
    })
  }
  // キーボード（Enter・スペース）でも押せるようにする（情報の吹き出しは開け閉め）
  element.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return
    if (onActivate) {
      event.preventDefault()
      onActivate()
    } else if (marker.getPopup()) {
      event.preventDefault()
      marker.togglePopup()
    }
  })
  return marker
}

/** ピンをクルンと 1 回転させてから then を呼ぶ（回っている間は二重に押せない） */
function spinMarker(marker: maplibregl.Marker, then: () => void) {
  const el = marker.getElement()
  if (el.classList.contains('spot-spin')) return
  el.classList.add('spot-spin')
  playSound('tap')
  window.setTimeout(() => {
    el.classList.remove('spot-spin')
    then()
  }, SPIN_MS)
}

function setMarkerIcon(marker: maplibregl.Marker, icon: PinIcon) {
  marker.getElement().innerHTML = icon.html
  marker.setOffset([-icon.anchor[0], -icon.anchor[1]])
}

/** 自分のまわりの円（地図に描くため、円をなぞる多角形にする） */
function circlePolygon([lng, lat]: LngLat, radiusM: number): GeoJSON.Feature<GeoJSON.Polygon> {
  const steps = 48
  const dLat = radiusM / 111_320
  const dLng = radiusM / (111_320 * Math.cos((lat * Math.PI) / 180))
  const ring: LngLat[] = []
  for (let i = 0; i <= steps; i += 1) {
    const a = (i / steps) * 2 * Math.PI
    ring.push([lng + dLng * Math.cos(a), lat + dLat * Math.sin(a)])
  }
  return { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [ring] } }
}

/** 自分のまわりの、チェックインできる範囲（半径 REACH_RADIUS_M）の円 */
const REACH_SOURCE = 'me-reach'

/** 吹き出しと地図の端との余白（px）。下は「スポット一覧」のバーのぶんも空ける */
const POPUP_MARGIN = 12

/** 画面いっぱいの地図の上にある「スポット一覧」「クエスト」のバーの高さ（吹き出しが隠れないように空ける） */
const TOP_BAR_PX = 64

/**
 * 吹き出しが地図からはみ出すときは、収まるように地図を動かす（Leaflet の autoPan と同じ）。
 * 画面いっぱいの地図では、上の「スポット一覧」「クエスト」のバーの分も空ける
 */
function panPopupIntoView(map: maplibregl.Map, popup: maplibregl.Popup) {
  const element = popup.getElement()
  if (!element) return
  const box = element.getBoundingClientRect()
  const area = map.getContainer().getBoundingClientRect()
  const topLimit = area.top + POPUP_MARGIN + (map.getContainer().classList.contains('map-fullscreen') ? TOP_BAR_PX : 0)
  const bottomLimit = area.bottom - POPUP_MARGIN
  let dx = 0
  let dy = 0
  if (box.top < topLimit) dy = box.top - topLimit
  else if (box.bottom > bottomLimit) dy = Math.min(box.bottom - bottomLimit, box.top - topLimit)
  if (box.left < area.left + POPUP_MARGIN) dx = box.left - (area.left + POPUP_MARGIN)
  else if (box.right > area.right - POPUP_MARGIN) dx = box.right - (area.right - POPUP_MARGIN)
  if (dx !== 0 || dy !== 0) map.panBy([dx, dy])
}

/** 情報の吹き出しを作る。開いている吹き出しを opened に記録する */
function createPopup(map: maplibregl.Map, content: HTMLElement, offset: number | undefined, opened: Set<maplibregl.Popup>) {
  // 吹き出しは、いつもピンの上に出す（地図を動かして画面に収める）
  const popup = new maplibregl.Popup({ offset: offset ?? 0, anchor: 'bottom', maxWidth: '280px', focusAfterOpen: false }).setDOMContent(content)
  popup.on('open', () => {
    opened.add(popup)
    // 吹き出しの大きさが決まってから測る
    requestAnimationFrame(() => {
      if (popup.isOpen()) panPopupIntoView(map, popup)
    })
  })
  popup.on('close', () => {
    opened.delete(popup)
  })
  return popup
}

type PointProps = { kind: 'spot'; index: number } | { kind: 'small'; index: number }
const TIER_RANK: Record<SpotTier, number> = { large: 0, medium: 1, small: 2 }

/** 吹き出しの「テスト：着いたことにする」（テスト用の操作がオンのときだけ） */
function demoArriveButton(onClick: () => void): HTMLButtonElement {
  const button = document.createElement('button')
  button.type = 'button'
  button.textContent = 'テスト：着いたことにする'
  button.style.cssText = 'margin-top:8px;min-height:36px;width:100%;border:3px solid #3d2b1f;border-radius:10px;background:#e4f4e5;font-weight:bold;cursor:pointer'
  button.addEventListener('click', onClick)
  return button
}

function spotPopup(spot: TouristSpot, visited: boolean, onOpen: () => void, onDemo?: () => void): HTMLElement {
  const reward = getItem(spot.rewardItemId)
  const large = spot.tier === 'large'
  const popup = document.createElement('div')
  popup.style.maxWidth = large ? '240px' : '210px'
  const iconSize = large ? 48 : 32
  const icon = pixelSvgString(SPOT_OBJECT_SIZE, SPOT_OBJECT_SIZE, [spotObject(spot).layer], { width: iconSize, height: iconSize })
  popup.innerHTML = `<div style="display:flex;gap:8px;align-items:center">
      <div style="flex:none;width:${iconSize + 10}px;height:${iconSize + 10}px;border-radius:12px;border:2px solid ${TIER_STYLES[spot.tier].hex};background:#fff8ee;display:flex;align-items:center;justify-content:center">${icon}</div>
      <div>
        <span style="display:inline-block;border-radius:9999px;background:${TIER_STYLES[spot.tier].hex};color:#fff;font-size:11px;font-weight:bold;padding:1px 6px;vertical-align:middle">${mikansHtml(spot.tier, 13)}</span>
        <p style="font-weight:bold;font-size:${large ? 16 : 15}px;margin:2px 0 0;line-height:1.3">${escapeHtml(spot.name)}</p>
        <p style="margin:1px 0 0;color:#6b5546;font-size:12px">${escapeHtml(categoryLabel(spotCategory(spot)))}・${escapeHtml(spot.municipality)}・${visited ? '訪問済み' : '未訪問'}</p>
      </div>
    </div>
    <p style="margin:6px 0 0;font-size:${large ? 13 : 12}px;line-height:1.5">${escapeHtml(large ? spot.description : shortDescription(spot))}</p>
    ${reward ? `<p style="margin:4px 0 0;font-size:13px">限定アイテム：<b>${visited ? escapeHtml(reward.name) : '？？？'}</b>（${exchangePrice(reward.rarity).toLocaleString('ja-JP')}みかんポイントで交換${visited ? '' : '・訪れると交換できる'}）</p>` : ''}
    <p style="margin:2px 0 0;font-size:12px;color:#8a4a05;font-weight:bold">${escapeHtml(tierRewardText(spot.tier))}</p>`
  const button = document.createElement('button')
  button.type = 'button'
  button.textContent = 'くわしく見る・チェックイン'
  button.style.cssText = 'margin-top:8px;min-height:40px;width:100%;border:3px solid #3d2b1f;border-radius:10px;background:#ffd27a;font-weight:bold;cursor:pointer'
  button.addEventListener('click', onOpen)
  popup.appendChild(button)
  if (onDemo) popup.appendChild(demoArriveButton(onDemo))
  popup.appendChild(directionsAnchor(spot, spot.name))
  return popup
}

/** 吹き出しの「Google マップで道案内」（地図の吹き出しは React の外で作るため、リンクも DOM で作る） */
function directionsAnchor(destination: { latitude: number; longitude: number }, name: string): HTMLAnchorElement {
  const link = document.createElement('a')
  link.href = directionsUrl(destination)
  link.target = '_blank'
  link.rel = 'noopener noreferrer'
  link.textContent = DIRECTIONS_LABEL
  link.setAttribute('aria-label', directionsAriaLabel(name))
  link.style.cssText =
    'margin-top:6px;min-height:40px;width:100%;box-sizing:border-box;border:3px solid #3d2b1f;border-radius:10px;background:#e8f6f8;color:#3d2b1f;font-weight:bold;display:flex;align-items:center;justify-content:center;text-decoration:none'
  return link
}

export function SpotMap({
  visits,
  character,
  trackLocation,
  focusSpotId,
  onPosition,
  onLocationError,
  spots = SPOTS,
  smallSpots = [],
  claimedSmallSpotIds = [],
  onDemoArrive,
  demoSpin,
  focusPoint,
  fullScreen = false,
  controlsBottom,
  onViewChange,
  onReach,
}: {
  /** 画面いっぱいに出す（冒険の画面）。上の「AIにおまかせ」のバーのぶん、吹き出しを下げる */
  fullScreen?: boolean
  /** 右下の「現在地へ」「全体を見る」の下の位置（CSS の長さ）。下にバーを置く画面で、その上に出す。省略時は出典のすぐ上 */
  controlsBottom?: string
  /** この場所に地図を寄せる（値が変わるたびに動く） */
  focusPoint?: { latitude: number; longitude: number; at: number }
  visits: readonly Visit[]
  character: Character
  /** 地図に出す中・大スポット（フィルターで絞り込んだもの） */
  spots?: readonly TouristSpot[]
  /** 小スポット */
  smallSpots?: readonly SmallSpot[]
  /** いまは報酬を受け取れない小スポット */
  claimedSmallSpotIds?: readonly string[]
  /**
   * テスト用の操作がオンのときだけ：スポットのポップアップの「テスト：着いたことにする」を押したとき、
   * または demoSpin で頼まれたとき。ピンがクルンと回ったあとに呼ぶ（本当に着いたときと同じ演出）
   */
  onDemoArrive?: (target: ArrivalTarget) => void
  /** 一覧の「テスト：着いた」から：地図をそのスポットに寄せて、ピンを回してから onDemoArrive を呼ぶ */
  demoSpin?: { target: ArrivalTarget; at: number } | null
  /** 現在地を表示するか（利用者が許可したとき true） */
  trackLocation: boolean
  /** このスポットに地図を寄せて情報を開く（値が変わるたびに動く） */
  focusSpotId?: { spotId: string; at: number }
  onPosition?: (position: MapPosition) => void
  onLocationError?: (code: number) => void
  /** 表示している範囲の中心と拡大率（256px 基準）が変わったとき（小スポットを範囲で読み込むため） */
  onViewChange?: (view: { latitude: number; longitude: number; zoom: number }) => void
  /** 自分のまわり（半径 REACH_RADIUS_M）の円の中のスポットをタップしたとき（クルンと回ったあと）。チェックインする */
  onReach?: (target: ArrivalTarget) => void
}) {
  const container = useRef<HTMLDivElement>(null)
  const map = useRef<maplibregl.Map | null>(null)
  const walker = useRef<maplibregl.Marker | null>(null)
  const pendingReach = useRef<GeoJSON.Feature<GeoJSON.Polygon> | null>(null)
  const styleReady = useRef(false)
  const placedMarkers = useRef(new Map<string, maplibregl.Marker>())
  const spotMarkers = useRef(new Map<string, maplibregl.Marker>())
  /** テストの「着いた」で回しているピンのキー（作り直したピンも回すため） */
  const spinningKeys = useRef(new Set<string>())
  const openPopups = useRef(new Set<maplibregl.Popup>())
  const renderPins = useRef<() => void>(() => undefined)
  const centeredOnMe = useRef(false)
  const lastPosition = useRef<MapPosition | null>(null)
  const [hasPosition, setHasPosition] = useState(false)
  // WebGL が使えない端末では地図を作らず、案内だけ出す
  const [mapFailed, setMapFailed] = useState(() => !supportsWebGL())
  const navigate = useNavigate()
  // コールバックは毎回新しくなるため、最新のものを ref に入れて使う
  const callbacks = useRef({ onPosition, onLocationError, onViewChange, navigate, onDemoArrive, onReach })
  const characterRef = useRef(character)
  useEffect(() => {
    callbacks.current = { onPosition, onLocationError, onViewChange, navigate, onDemoArrive, onReach }
    characterRef.current = character
  }, [onPosition, onLocationError, onViewChange, navigate, onDemoArrive, onReach, character])

  // 地図（1 回だけ作る）
  useEffect(() => {
    if (!container.current || mapFailed) return
    let m: maplibregl.Map
    try {
      m = new maplibregl.Map({
        container: container.current,
        center: EHIME_CENTER,
        zoom: toMapZoom(9),
        maxZoom: toMapZoom(MAX_ZOOM),
        // これまでの地図と同じく、マウスのホイールでは拡大しない（ページのスクロールと取り合わないように）
        scrollZoom: false,
        // 北を上に固定する（回転・傾きは使わない）
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
        maxPitch: 0,
        attributionControl: false,
        localIdeographFontFamily: JAPANESE_FONTS,
      })
    } catch {
      // WebGL の準備に失敗したときなど。スポット一覧は使えるので、地図の場所に案内だけ出す（描画の後に切り替える）
      const frame = requestAnimationFrame(() => setMapFailed(true))
      return () => cancelAnimationFrame(frame)
    }
    map.current = m
    m.touchZoomRotate.disableRotation()
    m.keyboard.disableRotation()
    // 拡大・縮小のボタンは出さない（指でつまむ・ダブルタップで拡大できる。上には「スポット一覧」「クエスト」を置く）
    m.addControl(new maplibregl.AttributionControl({ compact: false }), 'bottom-right')
    // 地名を日本語にした地図の style（出典は style の情報から右下に出る）
    m.setStyle(MAP_STYLE_URL, { transformStyle: (_previous, next) => japaneseLabels(next) })
    m.on('load', () => {
      styleReady.current = true
      m.addSource(REACH_SOURCE, { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
      m.addLayer({ id: 'me-reach-fill', type: 'fill', source: REACH_SOURCE, paint: { 'fill-color': '#ffb000', 'fill-opacity': 0.14 } })
      // オレンジの点線（線の太さ 3 に対して 8px・6px の間隔。Leaflet のときと同じ見た目）
      m.addLayer({
        id: 'me-reach-line',
        type: 'line',
        source: REACH_SOURCE,
        paint: { 'line-color': REACH_COLOR, 'line-width': 3, 'line-dasharray': [8 / 3, 2] },
      })
      if (pendingReach.current) (m.getSource(REACH_SOURCE) as maplibregl.GeoJSONSource).setData(pendingReach.current)
    })
    // 地図のデータが読めない（通信の失敗など）ときも、ピンと操作は使えるようにする。エラーの内容は出さない
    m.on('error', () => undefined)
    // 画面の大きさが変わったら（スマホのアドレスバーの出入りなど）、地図の大きさを合わせ直す
    const resize = new ResizeObserver(() => m.resize())
    resize.observe(container.current)
    m.fitBounds(spotsBounds(), { padding: 30, maxZoom: toMapZoom(13), animate: false })
    const onMove = () => {
      renderPins.current()
      const c = m.getCenter()
      callbacks.current.onViewChange?.({ latitude: c.lat, longitude: c.lng, zoom: appZoom(m) })
    }
    m.on('moveend', onMove)
    const placed = placedMarkers.current
    const markers = spotMarkers.current
    return () => {
      resize.disconnect()
      m.off('moveend', onMove)
      m.remove()
      map.current = null
      walker.current = null
      styleReady.current = false
      placed.clear()
      markers.clear()
    }
  }, [mapFailed])

  // ピン（中・大・小）。表示範囲・拡大率・データが変わるたびに描き直す
  const visitedKey = visits.map((v) => v.spotId).sort().join(',')
  const spotsKey = spots.map((s) => s.spotId).join(',')
  const smallKey = smallSpots.map((s) => s.osmId).join(',')
  const claimedKey = [...claimedSmallSpotIds].sort().join(',')
  // 円の中にあるスポット（s:中・大の ID / m:小の OSM ID）。受け取り済みの小スポットは入れない
  const [myPosition, setMyPosition] = useState<MapPosition | null>(null)
  const reachKey = useMemo(() => {
    if (!myPosition) return ''
    const claimed = new Set(claimedSmallSpotIds)
    const keys = [
      ...spots.filter((s) => distanceMeters(myPosition, s) <= REACH_RADIUS_M).map((s) => `s:${s.spotId}`),
      ...smallSpots.filter((s) => !claimed.has(s.osmId) && distanceMeters(myPosition, s) <= REACH_RADIUS_M).map((s) => `m:${s.osmId}`),
    ]
    return keys.sort().join(',')
  }, [myPosition, spots, smallSpots, claimedSmallSpotIds])
  const dataRef = useRef({ spots, smallSpots })
  useEffect(() => {
    dataRef.current = { spots, smallSpots }
  }, [spots, smallSpots])
  useEffect(() => {
    const m = map.current
    if (!m) return
    const { spots: majorSpots, smallSpots: small } = dataRef.current
    const visited = new Set(visitedKey ? visitedKey.split(',') : [])
    const claimed = new Set(claimedKey ? claimedKey.split(',') : [])
    const reach = new Set(reachKey ? reachKey.split(',') : [])
    // 円の中のスポットをタップ：クルンと回ってから、チェックインする（回っている間は二重に押せない）
    const spinThenReach = (marker: maplibregl.Marker, target: ArrivalTarget) =>
      spinMarker(marker, () => callbacks.current.onReach?.(target))
    // テスト：着いたことにする（吹き出しを閉じて、本当に着いたときと同じように回してから知らせる）
    const spinThenDemo = (marker: maplibregl.Marker, popup: maplibregl.Popup | undefined, target: ArrivalTarget) => {
      popup?.remove()
      spinMarker(marker, () => callbacks.current.onDemoArrive?.(target))
    }
    const points: Supercluster.PointFeature<PointProps>[] = [
      ...majorSpots.map((spot, index) => ({
        type: 'Feature' as const,
        properties: { kind: 'spot' as const, index },
        geometry: { type: 'Point' as const, coordinates: [spot.longitude, spot.latitude] },
      })),
      ...small.map((spot, index) => ({
        type: 'Feature' as const,
        properties: { kind: 'small' as const, index },
        geometry: { type: 'Point' as const, coordinates: [spot.longitude, spot.latitude] },
      })),
    ]
    const tierOf = (p: PointProps): SpotTier => (p.kind === 'small' ? 'small' : majorSpots[p.index].tier)
    // 大スポットは広く見ていても出す。中は 11 から、小は 14 から（それより前は点として数えない）
    const indexes = {
      large: new Supercluster<PointProps>({ radius: 46, maxZoom: 9 }).load(points.filter((p) => tierOf(p.properties) === 'large')),
      medium: new Supercluster<PointProps>({ radius: 46, maxZoom: 13 }).load(points.filter((p) => tierOf(p.properties) !== 'small')),
      all: new Supercluster<PointProps>({ radius: 40, maxZoom: 15 }).load(points),
    }
    const markers = spotMarkers.current
    const opened = openPopups.current
    const makePopup = (content: HTMLElement, offset?: number) => createPopup(m, content, offset, opened)
    // いま地図に置いているピン（キー → ピン）。表示範囲が変わったときは、増えた分と減った分だけを入れ替える
    // （開いている情報の吹き出しが、地図の自動スクロールで消えないように）
    const placed = placedMarkers.current
    // 作り直す前に開いていた情報は、作り直した後にもう一度開く
    // （近くのお店を読み込み終わったときなど、データが変わっても吹き出しが消えないように）
    const reopenKey = [...placed].find(([, marker]) => marker.getPopup()?.isOpen())?.[0]
    for (const marker of placed.values()) marker.remove()
    placed.clear()
    markers.clear()

    const render = () => {
      const zoom = appZoom(m)
      const b = m.getBounds()
      const padLng = (b.getEast() - b.getWest()) * 0.2
      const padLat = (b.getNorth() - b.getSouth()) * 0.2
      const level = zoom >= SMALL_SPOT_MIN_ZOOM ? 'all' : zoom >= MEDIUM_MIN_ZOOM ? 'medium' : 'large'
      const index = indexes[level]
      const wanted = new Set<string>()
      const bbox: [number, number, number, number] = [b.getWest() - padLng, b.getSouth() - padLat, b.getEast() + padLng, b.getNorth() + padLat]
      for (const feature of index.getClusters(bbox, zoom)) {
        const [lng, lat] = feature.geometry.coordinates
        const props = feature.properties as Supercluster.ClusterProperties | PointProps
        const key =
          'cluster' in props && props.cluster
            ? `c:${level}:${zoom}:${props.cluster_id}`
            : (props as PointProps).kind === 'spot'
              ? `s:${majorSpots[(props as PointProps).index].spotId}`
              : `m:${small[(props as PointProps).index].osmId}`
        wanted.add(key)
        if (placed.has(key)) continue
        const add = (marker: maplibregl.Marker) => {
          // テストの「着いた」で回している途中に作り直したピンは、続けて回す
          if (spinningKeys.current.has(key)) marker.getElement().classList.add('spot-spin')
          marker.addTo(m)
          placed.set(key, marker)
          return marker
        }
        if ('cluster' in props && props.cluster) {
          const leaves = index.getLeaves(props.cluster_id, Infinity)
          const top = leaves.reduce<SpotTier>((acc, leaf) => {
            const t = tierOf(leaf.properties)
            return TIER_RANK[t] < TIER_RANK[acc] ? t : acc
          }, 'small')
          const clusterId = props.cluster_id
          // 押すと、まとめがほどける拡大率まで寄る
          const expand = () =>
            m.easeTo({ center: [lng, lat], zoom: toMapZoom(Math.max(zoom + 1, Math.min(index.getClusterExpansionZoom(clusterId), 18))) })
          add(createMarker(clusterIcon(props.point_count, top), [lng, lat], { title: `${props.point_count}か所のスポット`, zIndex: 300, onActivate: expand }))
          continue
        }
        const p = props as PointProps
        if (p.kind === 'spot') {
          const spot = majorSpots[p.index]
          const isVisited = visited.has(spot.spotId)
          const reachable = reach.has(`s:${spot.spotId}`)
          const icon = spotIcon(spot, isVisited, reachable)
          const at: LngLat = [spot.longitude, spot.latitude]
          let marker: maplibregl.Marker
          if (reachable) {
            // 円の中なら、タップでチェックイン（情報の吹き出しは出さない）。自分のキャラ（1000）より手前に出して押しやすくする
            marker = createMarker(icon, at, {
              title: `${spot.name}（タップでチェックイン）`,
              zIndex: 1100,
              onActivate: () => spinThenReach(marker, { tier: spot.tier as 'large' | 'medium', spot }),
            })
          } else {
            const target: ArrivalTarget = { tier: spot.tier as 'large' | 'medium', spot }
            const onDemo = callbacks.current.onDemoArrive ? () => spinThenDemo(marker, marker.getPopup(), target) : undefined
            marker = createMarker(icon, at, { title: spot.name, zIndex: spot.tier === 'large' ? 500 : 200 }).setPopup(
              makePopup(
                spotPopup(spot, isVisited, () => callbacks.current.navigate(`/adventure/spots/${spot.spotId}`), onDemo),
                icon.popupOffset,
              ),
            )
          }
          add(marker)
          markers.set(spot.spotId, marker)
        } else {
          const spot = small[p.index]
          const isClaimed = claimed.has(spot.osmId)
          const content = document.createElement('div')
          content.innerHTML = `<p style="margin:0"><span style="display:inline-block;border-radius:9999px;background:${TIER_STYLES.small.hex};color:#fff;font-size:11px;font-weight:bold;padding:1px 6px;vertical-align:middle">${mikansHtml('small', 13)}</span>${isClaimed ? '<span style="margin-left:4px;font-size:11px;color:#2e7d32;font-weight:bold">受け取り済み（時間をあけるとまた）</span>' : ''}</p>
            <p style="font-weight:bold;font-size:14px;margin:2px 0 0">${escapeHtml(spot.name)}</p>
            <p style="margin:1px 0 0;color:#6b5546;font-size:12px">${escapeHtml(spot.category)}・${escapeHtml(tierRewardText('small'))}</p>`
          const reachable = reach.has(`m:${spot.osmId}`)
          const icon = smallSpotIcon(isClaimed, reachable)
          const popup = makePopup(content, icon.popupOffset)
          const at: LngLat = [spot.longitude, spot.latitude]
          let marker: maplibregl.Marker
          if (callbacks.current.onDemoArrive && !isClaimed) {
            content.appendChild(demoArriveButton(() => spinThenDemo(marker, popup, { tier: 'small', spot })))
          }
          content.appendChild(directionsAnchor(spot, spot.name))
          if (reachable) {
            marker = createMarker(icon, at, {
              title: `${spot.name}（タップでチェックイン）`,
              zIndex: 1100,
              onActivate: () => spinThenReach(marker, { tier: 'small', spot }),
            })
          } else {
            marker = createMarker(icon, at, { title: spot.name, zIndex: 100 }).setPopup(popup)
          }
          add(marker)
        }
      }
      for (const [key, marker] of placed) {
        if (wanted.has(key)) continue
        marker.remove()
        placed.delete(key)
        if (key.startsWith('s:')) markers.delete(key.slice(2))
      }
    }
    renderPins.current = render
    render()
    if (reopenKey) placed.get(reopenKey)?.togglePopup()
  }, [visitedKey, spotsKey, smallKey, claimedKey, reachKey])

  // キャラクターの見た目が変わったら、現在地のアイコンを差し替える
  useEffect(() => {
    if (walker.current) setMarkerIcon(walker.current, walkerIcon(character))
  }, [character])

  // 現在地（地図を開いている間だけ追いかける）
  useEffect(() => {
    if (!trackLocation || typeof navigator === 'undefined' || !navigator.geolocation) return
    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const next: MapPosition = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracyM: position.coords.accuracy,
        }
        lastPosition.current = next
        setHasPosition(true)
        setMyPosition(next)
        callbacks.current.onPosition?.(next)
        const m = map.current
        if (!m) return
        const at: LngLat = [next.longitude, next.latitude]
        if (walker.current) walker.current.setLngLat(at)
        else walker.current = createMarker(walkerIcon(characterRef.current), at, { title: '現在地', zIndex: 1000, interactive: false }).addTo(m)
        // 自分のまわりの円（半径 REACH_RADIUS_M）。この中のスポットをタップするとチェックインできる
        // （地図の style を読み込む前なら、読み込んだ後に描く）
        pendingReach.current = circlePolygon(at, REACH_RADIUS_M)
        if (styleReady.current) (m.getSource(REACH_SOURCE) as maplibregl.GeoJSONSource | undefined)?.setData(pendingReach.current)
        // 最初の 1 回だけ、愛媛県内にいれば現在地に地図を寄せる（拡大率 16：小スポットのピンも見える）
        if (!centeredOnMe.current && inEhime(at)) {
          centeredOnMe.current = true
          m.jumpTo({ center: at, zoom: toMapZoom(16) })
        }
      },
      (error) => callbacks.current.onLocationError?.(error.code),
      { enableHighAccuracy: true, maximumAge: 5_000, timeout: 20_000 },
    )
    return () => navigator.geolocation.clearWatch(watchId)
  }, [trackLocation])

  // 一覧から選んだお店（小スポット）に地図を寄せる（小スポットのピンが見える拡大率にする）
  useEffect(() => {
    if (!focusPoint || !map.current) return
    map.current.jumpTo({ center: [focusPoint.longitude, focusPoint.latitude], zoom: toMapZoom(17) })
    container.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [focusPoint])

  // 一覧などから選んだスポットに地図を寄せ、情報を開く（まとめたピンがほどける拡大率にする）
  useEffect(() => {
    if (!focusSpotId || !map.current) return
    const spot = dataRef.current.spots.find((s) => s.spotId === focusSpotId.spotId) ?? SPOTS.find((s) => s.spotId === focusSpotId.spotId)
    if (!spot) return
    map.current.jumpTo({ center: [spot.longitude, spot.latitude], zoom: toMapZoom(16) })
    renderPins.current()
    const marker = spotMarkers.current.get(spot.spotId)
    if (marker && !marker.getPopup()?.isOpen()) marker.togglePopup()
    container.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [focusSpotId])

  // 一覧の「テスト：着いた」：そのスポットに地図を寄せて、ピンをクルンと回してから知らせる（本当に着いたときと同じ演出）
  useEffect(() => {
    if (!demoSpin) return
    const { target } = demoSpin
    const done = () => callbacks.current.onDemoArrive?.(target)
    const m = map.current
    if (!m) {
      done()
      return
    }
    m.jumpTo({ center: [target.spot.longitude, target.spot.latitude], zoom: toMapZoom(17) })
    renderPins.current()
    const key = target.tier === 'small' ? `m:${target.spot.osmId}` : `s:${target.spot.spotId}`
    if (!placedMarkers.current.has(key)) {
      done()
      return
    }
    // 地図を動かすと、近くのお店を読み込み直してピンが作り直されることがある。作り直したピンも回るよう、
    // 回しているピンのキーを覚えておく（render が新しいピンにも spot-spin を付ける）
    const spinning = spinningKeys.current
    const placed = placedMarkers.current
    spinning.add(key)
    placed.get(key)?.getElement().classList.add('spot-spin')
    playSound('tap')
    const timer = window.setTimeout(() => {
      spinning.delete(key)
      placed.get(key)?.getElement().classList.remove('spot-spin')
      done()
    }, SPIN_MS)
    return () => {
      window.clearTimeout(timer)
      spinning.delete(key)
    }
  }, [demoSpin])

  const goToMe = () => {
    const position = lastPosition.current
    if (position && map.current) map.current.easeTo({ center: [position.longitude, position.latitude], zoom: toMapZoom(16) })
  }
  const showAll = () => {
    map.current?.fitBounds(spotsBounds(), { padding: 30, maxZoom: toMapZoom(13) })
  }

  return (
    <div className={fullScreen ? 'relative h-full' : 'relative'}>
      <div
        ref={container}
        role="region"
        aria-label="愛媛県の観光スポットの地図"
        className={
          fullScreen
            ? 'map-fullscreen relative z-0 h-full overflow-hidden lg:rounded-2xl lg:border-[3px] lg:border-ink'
            : 'relative z-0 h-[52vh] min-h-72 overflow-hidden rounded-2xl border-[3px] border-ink lg:h-[60vh]'
        }
      />
      {mapFailed && (
        <div role="status" className="absolute inset-0 z-[500] flex items-center justify-center bg-seto-50 p-6 text-center text-sm font-bold">
          この端末では地図を表示できませんでした。スポット一覧から選んでください。
        </div>
      )}
      {/* 現在地へ・全体を見る（右下。出典の上） */}
      <div
        hidden={mapFailed}
        className="pointer-events-none absolute right-2 bottom-8 z-[500] flex flex-col gap-2"
        style={controlsBottom ? { bottom: controlsBottom } : undefined}
      >
        {hasPosition && (
          <button
            type="button"
            onClick={goToMe}
            className="pointer-events-auto min-h-11 rounded-full border-[3px] border-ink bg-white px-3 text-sm font-bold shadow-[0_3px_0_0_var(--color-ink)]"
          >
            現在地へ
          </button>
        )}
        <button
          type="button"
          onClick={showAll}
          className="pointer-events-auto min-h-11 rounded-full border-[3px] border-ink bg-white px-3 text-sm font-bold shadow-[0_3px_0_0_var(--color-ink)]"
        >
          全体を見る
        </button>
      </div>
    </div>
  )
}

/** この端末で WebGL（MapLibre の描画に必要）が使えるか */
function supportsWebGL(): boolean {
  if (typeof document === 'undefined') return false
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'))
  } catch {
    return false
  }
}

/** 登録している中・大スポット全体が入る範囲 */
function spotsBounds(): maplibregl.LngLatBounds {
  const bounds = new maplibregl.LngLatBounds()
  for (const s of SPOTS) bounds.extend([s.longitude, s.latitude])
  return bounds
}
