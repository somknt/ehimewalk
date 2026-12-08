// 愛媛県の冒険マップ。地図は OpenStreetMap（API キー不要）を Leaflet で表示する。
// OpenStreetMap のタイル利用規約に従い、出典を地図の右下に表示する。利用者が増えたら、商用利用できる地図サービスに切り替える。
// 現在地は、利用者が許可したときだけ、この地図を開いている間に取得して自分のキャラクターで表示する。
// 現在地は端末の外に送らず、保存もしない（チェックインのときだけ、判定のためにその時点の位置を送る）。
//
// スポットの出し方（.kiro/specs/ehime-spot-expansion/design.md 6 章）
// - 拡大率 10 まで：大スポットだけ / 11〜13：中・大 / 14 から：小スポットも
// - 近くに集まっているピンは、supercluster でまとめて数を出す（押すと拡大する）
// - 地図は 1 回だけ作り、ピンは表示範囲が変わるたびに描き直す（訪問やフィルターが変わっても地図は作り直さない）
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import Supercluster from 'supercluster'
import type { SmallSpot } from '../../api'
import { MIKAN_ART } from '../../components/icons'
import { pixelSvgString } from '../../components/pixelSvg'
import { TierMikans } from '../../components/TierMikans'
import { getItem } from '../../data/items'
import { SPOTS } from '../../data/spots'
import { exchangePrice } from '../../domain/mikanPoints'
import { categoryLabel, spotCategory } from '../../domain/spotCategories'
import { distanceMeters } from '../../domain/geo'
import { REACH_RADIUS_M, shortDescription, TIER_MIKANS, TIER_STYLES, tierRewardText } from '../../domain/spotTiers'
import type { Character, SpotTier, TouristSpot, Visit } from '../../domain/types'
import { buildCharacterLayers } from '../character/characterLayers'
import { CHARACTER_HEIGHT, CHARACTER_WIDTH } from '../character/sprites'
import type { ArrivalTarget } from '../smallSpots/arrival'
import { playSound } from '../sound/sound'
import { MEDIUM_MIN_ZOOM, SHOP_OBJECT, SMALL_SPOT_MIN_ZOOM, SPOT_OBJECT_SIZE, spotObject } from './spotObjects'

/** 愛媛県の中心付近 */
const EHIME_CENTER: L.LatLngTuple = [33.84, 132.77]
/** 現在地がこの範囲（愛媛県のまわり）なら、現在地に地図を寄せる */
const EHIME_BOUNDS = L.latLngBounds([32.8, 131.9], [34.5, 133.8])


export interface MapPosition {
  latitude: number
  longitude: number
  accuracyM: number
}

const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c)

const TIER_SHORT: Record<SpotTier, string> = { large: '大', medium: '中', small: '小' }
const PIN_SIZE: Record<SpotTier, number> = { large: 48, medium: 36, small: 24 }

/**
 * スポットのピン（ドット絵）。色だけでなく形でも見分けられるようにする
 * 大：濃いオレンジの枠の大きなピン＋みかん 3 個 / 中：黄色の枠のピン＋みかん 2 個 / 小：黄緑の枠の小さな丸＋みかん 1 個
 */
function spotIcon(spot: TouristSpot, visited: boolean, reachable = false): L.DivIcon {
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
  return L.divIcon({
    className: '',
    iconSize: [size, size + 12],
    iconAnchor: [size / 2, size + 10],
    popupAnchor: [0, -size - 8],
    html: `<div ${reachable ? 'class="spot-reach" ' : ''}style="position:relative;width:${size}px;height:${size + 12}px" aria-label="${TIER_SHORT[tier]}スポット${reachable ? '（タップでチェックイン）' : ''}">
      <div style="width:${size}px;height:${size}px;border-radius:${tier === 'large' ? '14px' : '50%'};background:${visited ? '#eef8ee' : '#fffdf6'};border:3px solid #3d2b1f;box-shadow:0 0 0 3px ${reachable ? REACH_COLOR : color},2px 3px 0 3px #3d2b1f;display:flex;align-items:center;justify-content:center">${art}</div>
      <div style="position:absolute;left:${size / 2 - 6}px;top:${size}px;width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-top:11px solid #3d2b1f"></div>
      ${mark}
      ${check}
      ${reachable ? tapBubble(-mikan - 18) : ''}
    </div>`,
  })
}

/** みかんを段階の数だけ並べた HTML（地図のピンとポップアップ用。小 1 個・中 2 個・大 3 個） */
function mikansHtml(tier: SpotTier, size: number): string {
  const one = pixelSvgString(8, 8, [MIKAN_ART], { width: size, height: size })
  return `<span style="display:inline-flex;align-items:center;filter:drop-shadow(1px 1px 0 #3d2b1f)" aria-hidden="true">${Array.from({ length: TIER_MIKANS[tier] }, (_, i) => `<span style="display:inline-flex;margin-left:${i === 0 ? 0 : -2}px">${one}</span>`).join('')}</span>`
}

/** 円の中のスポットに出す「タップ！」の吹き出し */
function tapBubble(top: number): string {
  return `<span style="position:absolute;left:50%;top:${top}px;transform:translateX(-50%);white-space:nowrap;border-radius:9999px;border:2px solid #3d2b1f;background:${REACH_COLOR};color:#fff;font-size:10px;font-weight:bold;line-height:1;padding:2px 5px;text-shadow:1px 1px 0 #3d2b1f">タップ！</span>`
}

/** 小スポットのピン（黄緑の枠の小さな丸・約 24px。右上にみかん 1 個）。受け取り待ちのお店は ✓ */
function smallSpotIcon(claimed: boolean, reachable = false): L.DivIcon {
  const art = pixelSvgString(SPOT_OBJECT_SIZE, SPOT_OBJECT_SIZE, [SHOP_OBJECT], { width: 14, height: 14 })
  return L.divIcon({
    className: '',
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    popupAnchor: [0, -12],
    html: `<div ${reachable ? 'class="spot-reach" ' : ''}style="position:relative;width:24px;height:24px;border-radius:50%;background:${claimed ? '#eef8ee' : '#fffdf6'};border:2px solid #3d2b1f;box-shadow:0 0 0 3px ${reachable ? REACH_COLOR : TIER_STYLES.small.hex},1px 2px 0 3px #3d2b1f;display:flex;align-items:center;justify-content:center;color:#2e7d32;font-size:12px;font-weight:bold;opacity:${claimed ? 0.75 : 1}">${claimed ? '✓' : art}<span style="position:absolute;right:-6px;top:-7px">${mikansHtml('small', 11)}</span>${reachable ? tapBubble(-24) : ''}</div>`,
  })
}

/** まとめたピン（数を出す）。中に大スポットがあれば濃いオレンジ、中スポットがあれば黄色、小だけなら黄緑 */
function clusterIcon(count: number, tier: SpotTier): L.DivIcon {
  const size = count >= 50 ? 46 : count >= 10 ? 40 : 34
  return L.divIcon({
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<div style="width:${size}px;height:${size}px;border-radius:50%;background:${TIER_STYLES[tier].hex};border:3px solid #3d2b1f;box-shadow:0 0 0 3px #fff,2px 3px 0 3px #3d2b1f;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:bold;font-size:14px;text-shadow:1px 1px 0 #3d2b1f">${count}</div>`,
  })
}

/** 凡例。位はみかんの数で分かるので、文字は表示の条件だけ */
const LEGEND: { tier: SpotTier; note?: string }[] = [
  { tier: 'large' },
  { tier: 'medium', note: '少し拡大すると表示' },
  { tier: 'small', note: '近くを拡大すると表示' },
]
/** タップしたスポットが回る時間（index.css の spot-spin と同じ） */
const SPIN_MS = 700
/** 自分のまわりの、チェックインできる円の色 */
const REACH_COLOR = '#f08c00'

/** 現在地を表す、自分のキャラクター（歩いているように揺れる） */
function walkerIcon(character: Character): L.DivIcon {
  const art = pixelSvgString(CHARACTER_WIDTH, CHARACTER_HEIGHT, buildCharacterLayers(character), { width: 36, height: 50 })
  return L.divIcon({
    className: '',
    iconSize: [36, 58],
    iconAnchor: [18, 56],
    html: `<div class="map-walker" style="position:relative;width:36px;height:58px">
      <div class="map-walker-body">${art}</div>
      <div style="position:absolute;left:6px;bottom:0;width:24px;height:7px;border-radius:50%;background:rgba(61,43,31,.35)"></div>
    </div>`,
  })
}

type PointProps = { kind: 'spot'; index: number } | { kind: 'small'; index: number }
const TIER_RANK: Record<SpotTier, number> = { large: 0, medium: 1, small: 2 }

function spotPopup(spot: TouristSpot, visited: boolean, onOpen: () => void): HTMLElement {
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
  return popup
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
  onSmallSpotDemo,
  focusPoint,
  fullScreen = false,
  hideLegend = false,
  onViewChange,
  onReach,
}: {
  /** 画面いっぱいに出す（冒険の画面）。下の「スポット一覧」のぶん、ボタンと出典を上げる */
  fullScreen?: boolean
  /** 凡例を隠す（到着の知らせを上に出している間など） */
  hideLegend?: boolean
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
  /** テスト用の操作がオンのときだけ（管理者）：お店のポップアップから「着いたことにする」 */
  onSmallSpotDemo?: (spot: SmallSpot) => void
  /** 現在地を表示するか（利用者が許可したとき true） */
  trackLocation: boolean
  /** このスポットに地図を寄せて情報を開く（値が変わるたびに動く） */
  focusSpotId?: { spotId: string; at: number }
  onPosition?: (position: MapPosition) => void
  onLocationError?: (code: number) => void
  /** 表示している範囲の中心と拡大率が変わったとき（小スポットを範囲で読み込むため） */
  onViewChange?: (view: { latitude: number; longitude: number; zoom: number }) => void
  /** 自分のまわり（半径 80m）の円の中のスポットをタップしたとき（クルンと回ったあと）。チェックインする */
  onReach?: (target: ArrivalTarget) => void
}) {
  const container = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map | null>(null)
  const walker = useRef<L.Marker | null>(null)
  // 自分のまわりの、チェックインできる範囲（半径 80m）の円
  const reachCircle = useRef<L.Circle | null>(null)
  const pinLayer = useRef<L.LayerGroup | null>(null)
  const spotMarkers = useRef(new Map<string, L.Marker>())
  const renderPins = useRef<() => void>(() => undefined)
  const centeredOnMe = useRef(false)
  const lastPosition = useRef<MapPosition | null>(null)
  const [hasPosition, setHasPosition] = useState(false)
  const [popupOpen, setPopupOpen] = useState(false)
  const navigate = useNavigate()
  // コールバックは毎回新しくなるため、最新のものを ref に入れて使う
  const callbacks = useRef({ onPosition, onLocationError, onViewChange, navigate, onSmallSpotDemo, onReach })
  const characterRef = useRef(character)
  useEffect(() => {
    callbacks.current = { onPosition, onLocationError, onViewChange, navigate, onSmallSpotDemo, onReach }
    characterRef.current = character
  }, [onPosition, onLocationError, onViewChange, navigate, onSmallSpotDemo, onReach, character])

  // 地図（1 回だけ作る）
  useEffect(() => {
    if (!container.current) return
    const m = L.map(container.current, { center: EHIME_CENTER, zoom: 9, scrollWheelZoom: false, zoomControl: true })
    map.current = m
    m.on('popupopen', () => setPopupOpen(true))
    m.on('popupclose', () => setPopupOpen(false))
    // 画面の大きさが変わったら（スマホのアドレスバーの出入りなど）、地図の大きさを合わせ直す
    const resize = new ResizeObserver(() => m.invalidateSize())
    resize.observe(container.current)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(m)
    pinLayer.current = L.layerGroup().addTo(m)
    m.fitBounds(
      SPOTS.map((s): L.LatLngTuple => [s.latitude, s.longitude]),
      { padding: [30, 30], maxZoom: 13, animate: false },
    )
    const onMove = () => {
      renderPins.current()
      const c = m.getCenter()
      callbacks.current.onViewChange?.({ latitude: c.lat, longitude: c.lng, zoom: m.getZoom() })
    }
    m.on('moveend', onMove)
    return () => {
      resize.disconnect()
      m.off('moveend', onMove)
      m.remove()
      map.current = null
      walker.current = null
      reachCircle.current = null
      pinLayer.current = null
    }
  }, [])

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
    const layer = pinLayer.current
    if (!m || !layer) return
    const { spots: majorSpots, smallSpots: small } = dataRef.current
    const visited = new Set(visitedKey ? visitedKey.split(',') : [])
    const claimed = new Set(claimedKey ? claimedKey.split(',') : [])
    const reach = new Set(reachKey ? reachKey.split(',') : [])
    // 円の中のスポットをタップ：クルンと回ってから、チェックインする（回っている間は二重に押せない）
    const spinThenReach = (marker: L.Marker, target: ArrivalTarget) => {
      const el = marker.getElement()
      if (!el || el.classList.contains('spot-spin')) return
      el.classList.add('spot-spin')
      playSound('tap')
      window.setTimeout(() => {
        el.classList.remove('spot-spin')
        callbacks.current.onReach?.(target)
      }, SPIN_MS)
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
    // いま地図に置いているピン（キー → ピン）。表示範囲が変わったときは、増えた分と減った分だけを入れ替える
    // （開いている情報の吹き出しが、地図の自動スクロールで消えないように）
    const placed = new Map<string, L.Marker>()
    layer.clearLayers()
    markers.clear()

    const render = () => {
      const zoom = Math.round(m.getZoom())
      const b = m.getBounds().pad(0.2)
      const level = zoom >= SMALL_SPOT_MIN_ZOOM ? 'all' : zoom >= MEDIUM_MIN_ZOOM ? 'medium' : 'large'
      const index = indexes[level]
      const wanted = new Set<string>()
      for (const feature of index.getClusters([b.getWest(), b.getSouth(), b.getEast(), b.getNorth()], zoom)) {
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
        const add = (marker: L.Marker) => {
          marker.addTo(layer)
          placed.set(key, marker)
          return marker
        }
        if ('cluster' in props && props.cluster) {
          const leaves = index.getLeaves(props.cluster_id, Infinity)
          const top = leaves.reduce<SpotTier>((acc, leaf) => {
            const t = tierOf(leaf.properties)
            return TIER_RANK[t] < TIER_RANK[acc] ? t : acc
          }, 'small')
          const marker = add(L.marker([lat, lng], { icon: clusterIcon(props.point_count, top), title: `${props.point_count}か所`, alt: `${props.point_count}か所のスポット` }))
          const clusterId = props.cluster_id
          marker.on('click', () => m.setView([lat, lng], Math.max(zoom + 1, Math.min(index.getClusterExpansionZoom(clusterId), 18))))
          continue
        }
        const p = props as PointProps
        if (p.kind === 'spot') {
          const spot = majorSpots[p.index]
          const isVisited = visited.has(spot.spotId)
          const reachable = reach.has(`s:${spot.spotId}`)
          const marker = L.marker([spot.latitude, spot.longitude], {
            icon: spotIcon(spot, isVisited, reachable),
            title: reachable ? `${spot.name}（タップでチェックイン）` : spot.name,
            alt: spot.name,
            // 円の中のピンは、自分のキャラ（1000）より手前に出して押しやすくする
            zIndexOffset: reachable ? 1100 : spot.tier === 'large' ? 500 : 200,
          })
          // 円の中ならタップでチェックイン、外なら説明の吹き出し
          if (reachable) marker.on('click', () => spinThenReach(marker, { tier: spot.tier as 'large' | 'medium', spot }))
          else marker.bindPopup(spotPopup(spot, isVisited, () => callbacks.current.navigate(`/adventure/spots/${spot.spotId}`)))
          add(marker)
          markers.set(spot.spotId, marker)
        } else {
          const spot = small[p.index]
          const isClaimed = claimed.has(spot.osmId)
          const popup = document.createElement('div')
          popup.innerHTML = `<p style="margin:0"><span style="display:inline-block;border-radius:9999px;background:${TIER_STYLES.small.hex};color:#fff;font-size:11px;font-weight:bold;padding:1px 6px;vertical-align:middle">${mikansHtml('small', 13)}</span>${isClaimed ? '<span style="margin-left:4px;font-size:11px;color:#2e7d32;font-weight:bold">受け取り済み（時間をあけるとまた）</span>' : ''}</p>
            <p style="font-weight:bold;font-size:14px;margin:2px 0 0">${escapeHtml(spot.name)}</p>
            <p style="margin:1px 0 0;color:#6b5546;font-size:12px">${escapeHtml(spot.category)}・${escapeHtml(tierRewardText('small'))}</p>`
          if (callbacks.current.onSmallSpotDemo && !isClaimed) {
            const button = document.createElement('button')
            button.type = 'button'
            button.textContent = 'テスト：着いたことにする'
            button.style.cssText = 'margin-top:8px;min-height:36px;width:100%;border:3px solid #3d2b1f;border-radius:10px;background:#e4f4e5;font-weight:bold;cursor:pointer'
            button.addEventListener('click', () => {
              m.closePopup()
              callbacks.current.onSmallSpotDemo?.(spot)
            })
            popup.appendChild(button)
          }
          const reachable = reach.has(`m:${spot.osmId}`)
          const marker = L.marker([spot.latitude, spot.longitude], {
            icon: smallSpotIcon(isClaimed, reachable),
            title: reachable ? `${spot.name}（タップでチェックイン）` : spot.name,
            alt: spot.name,
            zIndexOffset: reachable ? 1100 : 0,
          })
          if (reachable) marker.on('click', () => spinThenReach(marker, { tier: 'small', spot }))
          else marker.bindPopup(popup)
          add(marker)
        }
      }
      for (const [key, marker] of placed) {
        if (wanted.has(key)) continue
        layer.removeLayer(marker)
        placed.delete(key)
        if (key.startsWith('s:')) markers.delete(key.slice(2))
      }
    }
    renderPins.current = render
    render()
  }, [visitedKey, spotsKey, smallKey, claimedKey, reachKey])

  // キャラクターの見た目が変わったら、現在地のアイコンを差し替える
  useEffect(() => {
    walker.current?.setIcon(walkerIcon(character))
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
        const latLng: L.LatLngTuple = [next.latitude, next.longitude]
        if (walker.current) walker.current.setLatLng(latLng)
        else walker.current = L.marker(latLng, { icon: walkerIcon(characterRef.current), title: '現在地', alt: '現在地', zIndexOffset: 1000, interactive: false }).addTo(m)
        // 自分のまわりの円（半径 80m）。この中のスポットをタップするとチェックインできる
        if (reachCircle.current) reachCircle.current.setLatLng(latLng)
        else
          reachCircle.current = L.circle(latLng, {
            radius: REACH_RADIUS_M,
            color: REACH_COLOR,
            weight: 3,
            dashArray: '8 6',
            fillColor: '#ffb000',
            fillOpacity: 0.14,
            interactive: false,
          }).addTo(m)
        // 最初の 1 回だけ、愛媛県内にいれば現在地に地図を寄せる（拡大率 16：小スポットのピンも見える）
        if (!centeredOnMe.current && EHIME_BOUNDS.contains(latLng)) {
          centeredOnMe.current = true
          m.setView(latLng, 16, { animate: false })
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
    map.current.setView([focusPoint.latitude, focusPoint.longitude], 17, { animate: false })
    container.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [focusPoint])

  // 一覧などから選んだスポットに地図を寄せ、情報を開く（まとめたピンがほどける拡大率にする）
  useEffect(() => {
    if (!focusSpotId || !map.current) return
    const spot = dataRef.current.spots.find((s) => s.spotId === focusSpotId.spotId) ?? SPOTS.find((s) => s.spotId === focusSpotId.spotId)
    if (!spot) return
    map.current.setView([spot.latitude, spot.longitude], 16, { animate: false })
    renderPins.current()
    spotMarkers.current.get(spot.spotId)?.openPopup()
    container.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [focusSpotId])

  const goToMe = () => {
    const position = lastPosition.current
    if (position && map.current) map.current.setView([position.latitude, position.longitude], 16)
  }
  const showAll = () => {
    map.current?.fitBounds(
      SPOTS.map((s): L.LatLngTuple => [s.latitude, s.longitude]),
      { padding: [30, 30], maxZoom: 13 },
    )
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
      {/* 凡例：大・中・小の見分け方（スポットの情報を開いている間は隠す） */}
      <div
        aria-label="地図の見方"
        hidden={popupOpen || hideLegend}
        className={`pointer-events-none absolute z-[500] rounded-xl border-2 border-ink bg-white/95 px-2 py-1 text-[0.68rem] leading-tight font-bold shadow-[0_2px_0_0_var(--color-ink)] ${
          fullScreen ? 'top-2 right-2' : 'bottom-7 left-2'
        }`}
      >
        {LEGEND.map((row) => (
          <p key={row.tier} className="flex items-center gap-1.5 py-0.5">
            {/* みかんの数で段階を表す（右にそろえるため、3 個ぶんの幅を取る） */}
            <span className="flex w-[2.4rem] shrink-0 justify-end">
              <TierMikans tier={row.tier} size={15} />
            </span>
            {row.note && <span className="text-[0.6rem] font-normal text-ink-soft">{row.note}</span>}
          </p>
        ))}
        {hasPosition && (
          <p className="mt-0.5 flex items-center gap-1.5 border-t border-ink/15 pt-1">
            <span aria-hidden="true" className="flex w-[2.4rem] shrink-0 justify-end">
              <span className="size-4 rounded-full border-[3px] border-dashed bg-[#ffb000]/20" style={{ borderColor: REACH_COLOR }} />
            </span>
            <span className="text-[0.6rem]">円の中をタップで<br />チェックイン</span>
          </p>
        )}
      </div>
      <div
        className={`pointer-events-none absolute right-2 z-[500] flex flex-col gap-2 ${fullScreen ? 'bottom-[calc(var(--sheet-bar,3.5rem)+1.75rem)]' : 'bottom-8'}`}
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
