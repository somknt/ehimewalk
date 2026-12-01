// 愛媛県の冒険マップ。地図は OpenStreetMap（API キー不要）を Leaflet で表示する。
// OpenStreetMap のタイル利用規約に従い、出典を地図の右下に表示する。利用者が増えたら、商用利用できる地図サービスに切り替える。
// 現在地は、利用者が許可したときだけ、この地図を開いている間に取得して自分のキャラクターで表示する。
// 現在地は端末の外に送らず、保存もしない（チェックインのときだけ、判定のためにその時点の位置を送る）。
// 近くのお店（小スポット）は、アプリに同梱した OpenStreetMap のデータから探す。
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import type { SmallSpot } from '../../api'
import { pixelSvgString } from '../../components/pixelSvg'
import { getItem } from '../../data/items'
import { SPOTS } from '../../data/spots'
import { shortDescription, SPOT_TIERS, TIER_STYLES, tierRewardText } from '../../domain/spotTiers'
import type { Character, SpotTier, Visit } from '../../domain/types'
import { buildCharacterLayers } from '../character/characterLayers'
import { CHARACTER_HEIGHT, CHARACTER_WIDTH } from '../character/sprites'
import { SPOT_OBJECT_SIZE, spotObject } from './spotObjects'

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

/** 大・中・小の目印（ピンの上の小さな札） */
const tierTag = (tier: SpotTier, size: number) =>
  `<span style="position:absolute;left:50%;top:${-size}px;transform:translateX(-50%);white-space:nowrap;border-radius:9999px;border:2px solid #3d2b1f;background:${TIER_STYLES[tier].hex};color:#fff;font-size:${size <= 10 ? 9 : 11}px;font-weight:bold;padding:0 ${size <= 10 ? 3 : 6}px;line-height:${size + 2}px">${TIER_SHORT[tier]}</span>`
const TIER_SHORT: Record<SpotTier, string> = { large: '大', medium: '中', small: '小' }

/** 登録スポットのピン。大スポットは大きく金色のふち、中スポットはひと回り小さく青いふち */
function spotIcon(spotIndex: number, visited: boolean): L.DivIcon {
  const spot = SPOTS[spotIndex]
  const large = spot.tier === 'large'
  const size = large ? 52 : 36
  const artSize = large ? 38 : 24
  const art = pixelSvgString(SPOT_OBJECT_SIZE, SPOT_OBJECT_SIZE, [spotObject(spot).layer], { width: artSize, height: artSize })
  const ring = TIER_STYLES[spot.tier].hex
  const check = large ? 20 : 16
  const badge = visited
    ? `<span style="position:absolute;top:-5px;right:-5px;width:${check}px;height:${check}px;border-radius:50%;background:#4caf50;border:2px solid #3d2b1f;color:#fff;font-size:${large ? 12 : 10}px;font-weight:bold;display:flex;align-items:center;justify-content:center">✓</span>`
    : ''
  const label = tierTag(spot.tier, large ? 14 : 12)
  return L.divIcon({
    className: '',
    iconSize: [size, size + 12],
    iconAnchor: [size / 2, size + 10],
    popupAnchor: [0, -size - 6],
    html: `<div style="position:relative;width:${size}px;height:${size + 12}px">
      <div style="width:${size}px;height:${size}px;border-radius:50%;background:${visited ? '#eef8ee' : '#fff8ee'};border:${large ? 3 : 2}px solid #3d2b1f;box-shadow:0 0 0 ${large ? 3 : 2}px ${ring},2px 3px 0 ${large ? 3 : 2}px #3d2b1f;display:flex;align-items:center;justify-content:center">${art}</div>
      <div style="position:absolute;left:${size / 2 - 5}px;top:${size - 2}px;width:0;height:0;border-left:5px solid transparent;border-right:5px solid transparent;border-top:12px solid #3d2b1f"></div>
      ${label}
      ${badge}
    </div>`,
  })
}

/** 小スポット（近くのお店）の小さなピン。「小」と分かるだけの目印 */
function smallSpotIcon(claimed: boolean): L.DivIcon {
  return L.divIcon({
    className: '',
    iconSize: [22, 22],
    iconAnchor: [11, 11],
    popupAnchor: [0, -11],
    html: `<div style="width:22px;height:22px;border-radius:50%;background:${claimed ? '#a5d6a7' : TIER_STYLES.small.hex};border:2px solid #3d2b1f;box-shadow:1px 2px 0 #3d2b1f;display:flex;align-items:center;justify-content:center;color:#fff;font-size:11px;font-weight:bold;line-height:1;opacity:${claimed ? 0.7 : 1}">${claimed ? '✓' : '小'}</div>`,
  })
}

/** 小スポットのピンを出す地図の拡大率（広く見ているときは出さない） */
const SMALL_SPOT_MIN_ZOOM = 14

const LEGEND: { tier: SpotTier; label: string; size: number; note?: string }[] = [
  { tier: 'large', label: '大スポット', size: 22 },
  { tier: 'medium', label: '中スポット', size: 18 },
  { tier: 'small', label: '小スポット（お店）', size: 15, note: '近くを拡大すると表示' },
]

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

export function SpotMap({
  visits,
  character,
  trackLocation,
  focusSpotId,
  onPosition,
  onLocationError,
  smallSpots = [],
  claimedSmallSpotIds = [],
  onSmallSpotDemo,
  focusPoint,
  fullScreen = false,
  hideLegend = false,
}: {
  /** 画面いっぱいに出す（冒険の画面）。下の「スポット一覧」のぶん、ボタンと出典を上げる */
  fullScreen?: boolean
  /** 凡例を隠す（到着の知らせを上に出している間など） */
  hideLegend?: boolean
  /** この場所に地図を寄せる（値が変わるたびに動く） */
  focusPoint?: { latitude: number; longitude: number; at: number }
  visits: readonly Visit[]
  character: Character
  /** 近くのお店（小スポット） */
  smallSpots?: readonly SmallSpot[]
  /** 今日チェックインしたお店 */
  claimedSmallSpotIds?: readonly string[]
  /** デモモードだけ：お店のポップアップから「着いたことにする」 */
  onSmallSpotDemo?: (spot: SmallSpot) => void
  /** 現在地を表示するか（利用者が許可したとき true） */
  trackLocation: boolean
  /** このスポットに地図を寄せて情報を開く（値が変わるたびに動く） */
  focusSpotId?: { spotId: string; at: number }
  onPosition?: (position: MapPosition) => void
  onLocationError?: (code: number) => void
}) {
  const container = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map | null>(null)
  const walker = useRef<L.Marker | null>(null)
  const accuracyCircle = useRef<L.Circle | null>(null)
  const spotMarkers = useRef(new Map<string, L.Marker>())
  const centeredOnMe = useRef(false)
  const lastPosition = useRef<MapPosition | null>(null)
  const [hasPosition, setHasPosition] = useState(false)
  const [popupOpen, setPopupOpen] = useState(false)
  const navigate = useNavigate()
  const visitedKey = visits.map((v) => v.spotId).sort().join(',')
  // コールバックは毎回新しくなるため、最新のものを ref に入れて使う
  const callbacks = useRef({ onPosition, onLocationError })
  const characterRef = useRef(character)
  useEffect(() => {
    callbacks.current = { onPosition, onLocationError }
    characterRef.current = character
  }, [onPosition, onLocationError, character])

  // 地図とスポットのピン
  useEffect(() => {
    if (!container.current) return
    const visited = new Set(visitedKey ? visitedKey.split(',') : [])
    const m = L.map(container.current, { center: EHIME_CENTER, zoom: 9, scrollWheelZoom: false, zoomControl: true })
    map.current = m
    // 地図を作り直したときは、もう一度現在地に寄せる
    centeredOnMe.current = false
    m.on('popupopen', () => setPopupOpen(true))
    m.on('popupclose', () => setPopupOpen(false))
    // 画面の大きさが変わったら（スマホのアドレスバーの出入りなど）、地図の大きさを合わせ直す
    const resize = new ResizeObserver(() => m.invalidateSize())
    resize.observe(container.current)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(m)

    const markers = spotMarkers.current
    const bounds: L.LatLngTuple[] = []
    SPOTS.forEach((spot, index) => {
      const isVisited = visited.has(spot.spotId)
      const position: L.LatLngTuple = [spot.latitude, spot.longitude]
      bounds.push(position)
      const reward = getItem(spot.rewardItemId)
      const large = spot.tier === 'large'
      const popup = document.createElement('div')
      popup.style.maxWidth = large ? '240px' : '210px'
      // 大スポット：アイコンとくわしい説明 / 中スポット：小さめのアイコンと短い説明
      const iconSize = large ? 48 : 32
      const icon = pixelSvgString(SPOT_OBJECT_SIZE, SPOT_OBJECT_SIZE, [spotObject(spot).layer], { width: iconSize, height: iconSize })
      popup.innerHTML = `<div style="display:flex;gap:8px;align-items:center">
          <div style="flex:none;width:${iconSize + 10}px;height:${iconSize + 10}px;border-radius:12px;border:2px solid ${TIER_STYLES[spot.tier].hex};background:#fff8ee;display:flex;align-items:center;justify-content:center">${icon}</div>
          <div>
            <span style="display:inline-block;border-radius:9999px;background:${TIER_STYLES[spot.tier].hex};color:#fff;font-size:11px;font-weight:bold;padding:0 6px">${SPOT_TIERS[spot.tier].label}</span>
            <p style="font-weight:bold;font-size:${large ? 16 : 15}px;margin:2px 0 0;line-height:1.3">${escapeHtml(spot.name)}</p>
            <p style="margin:1px 0 0;color:#6b5546;font-size:12px">${escapeHtml(spot.municipality)}・${isVisited ? '訪問済み' : '未訪問'}</p>
          </div>
        </div>
        <p style="margin:6px 0 0;font-size:${large ? 13 : 12}px;line-height:1.5">${escapeHtml(large ? spot.description : shortDescription(spot))}</p>
        ${reward ? `<p style="margin:4px 0 0;font-size:13px">限定アイテム：<b>${escapeHtml(reward.name)}</b></p>` : ''}
        <p style="margin:2px 0 0;font-size:12px;color:#8a4a05;font-weight:bold">${escapeHtml(tierRewardText(spot.tier))}</p>`
      const button = document.createElement('button')
      button.type = 'button'
      button.textContent = 'くわしく見る・チェックイン'
      button.style.cssText =
        'margin-top:8px;min-height:40px;width:100%;border:3px solid #3d2b1f;border-radius:10px;background:#ffd27a;font-weight:bold;cursor:pointer'
      button.addEventListener('click', () => navigate(`/adventure/spots/${spot.spotId}`))
      popup.appendChild(button)
      const marker = L.marker(position, { icon: spotIcon(index, isVisited), title: spot.name, alt: spot.name }).addTo(m).bindPopup(popup)
      markers.set(spot.spotId, marker)
    })
    // アニメーションさせると、直後に現在地へ寄せた表示が上書きされるため、最初は動かさずに合わせる
    if (bounds.length > 0) m.fitBounds(bounds, { padding: [40, 40], maxZoom: 13, animate: false })

    // 前に取得していた現在地があれば、キャラクターを置き直す（地図より先に現在地が分かったときは、ここで寄せる）
    if (lastPosition.current) {
      const { latitude, longitude } = lastPosition.current
      walker.current = L.marker([latitude, longitude], { icon: walkerIcon(characterRef.current), title: '現在地', alt: '現在地', zIndexOffset: 1000 }).addTo(m)
      if (!centeredOnMe.current && EHIME_BOUNDS.contains([latitude, longitude])) {
        centeredOnMe.current = true
        m.setView([latitude, longitude], 16, { animate: false })
      }
    }

    return () => {
      resize.disconnect()
      m.remove()
      map.current = null
      walker.current = null
      accuracyCircle.current = null
      markers.clear()
    }
  }, [visitedKey, navigate])

  // 近くのお店（小スポット）のピン。広く見ているときは隠す
  const smallKey = smallSpots.map((s) => s.osmId).join(',')
  const claimedKey = [...claimedSmallSpotIds].sort().join(',')
  const smallSpotsRef = useRef(smallSpots)
  const demoRef = useRef(onSmallSpotDemo)
  useEffect(() => {
    smallSpotsRef.current = smallSpots
    demoRef.current = onSmallSpotDemo
  }, [smallSpots, onSmallSpotDemo])
  useEffect(() => {
    const m = map.current
    if (!m || !smallKey) return
    const claimed = new Set(claimedKey ? claimedKey.split(',') : [])
    const layer = L.layerGroup()
    for (const spot of smallSpotsRef.current) {
      // 小スポットは「小スポット」と名前だけ（くわしい情報は出さない）
      const popup = document.createElement('div')
      popup.innerHTML = `<p style="margin:0"><span style="display:inline-block;border-radius:9999px;background:${TIER_STYLES.small.hex};color:#fff;font-size:11px;font-weight:bold;padding:0 6px">小スポット</span>${claimed.has(spot.osmId) ? '<span style="margin-left:4px;font-size:11px;color:#2e7d32;font-weight:bold">今日チェックイン済み</span>' : ''}</p>
        <p style="font-weight:bold;font-size:14px;margin:2px 0 0">${escapeHtml(spot.name)}</p>`
      if (demoRef.current && !claimed.has(spot.osmId)) {
        const button = document.createElement('button')
        button.type = 'button'
        button.textContent = 'デモ用：着いたことにする'
        button.style.cssText = 'margin-top:8px;min-height:36px;width:100%;border:3px solid #3d2b1f;border-radius:10px;background:#e4f4e5;font-weight:bold;cursor:pointer'
        button.addEventListener('click', () => {
          m.closePopup()
          demoRef.current?.(spot)
        })
        popup.appendChild(button)
      }
      L.marker([spot.latitude, spot.longitude], { icon: smallSpotIcon(claimed.has(spot.osmId)), title: spot.name, alt: spot.name })
        .bindPopup(popup)
        .addTo(layer)
    }
    const sync = () => {
      if (m.getZoom() >= SMALL_SPOT_MIN_ZOOM) layer.addTo(m)
      else layer.remove()
    }
    sync()
    m.on('zoomend', sync)
    return () => {
      m.off('zoomend', sync)
      layer.remove()
    }
  }, [visitedKey, smallKey, claimedKey])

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
        callbacks.current.onPosition?.(next)
        const m = map.current
        if (!m) return
        const latLng: L.LatLngTuple = [next.latitude, next.longitude]
        if (walker.current) walker.current.setLatLng(latLng)
        else walker.current = L.marker(latLng, { icon: walkerIcon(characterRef.current), title: '現在地', alt: '現在地', zIndexOffset: 1000 }).addTo(m)
        // GPS の誤差の範囲を薄い円で示す
        if (accuracyCircle.current) accuracyCircle.current.setLatLng(latLng).setRadius(next.accuracyM)
        else
          accuracyCircle.current = L.circle(latLng, {
            radius: next.accuracyM,
            color: '#2aa5bd',
            weight: 1,
            fillColor: '#4cc3d9',
            fillOpacity: 0.12,
            interactive: false,
          }).addTo(m)
        // 最初の 1 回だけ、愛媛県内にいれば現在地に地図を寄せる
        // （拡大率 16：近くのお店＝小スポットのピンも見える）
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

  // 一覧などから選んだスポットに地図を寄せる
  useEffect(() => {
    if (!focusSpotId) return
    const marker = spotMarkers.current.get(focusSpotId.spotId)
    if (!marker || !map.current) return
    // アニメーションさせると、情報を開いたときの自動移動で拡大が打ち消されるため、拡大を先に終わらせる
    map.current.setView(marker.getLatLng(), 15, { animate: false })
    marker.openPopup()
    container.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [focusSpotId])

  const goToMe = () => {
    const position = lastPosition.current
    if (position && map.current) map.current.setView([position.latitude, position.longitude], 16)
  }
  const showAll = () => {
    map.current?.fitBounds(
      SPOTS.map((s): L.LatLngTuple => [s.latitude, s.longitude]),
      { padding: [40, 40], maxZoom: 13 },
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
            <span
              aria-hidden="true"
              className="flex shrink-0 items-center justify-center rounded-full border-2 border-ink text-white"
              style={{ background: TIER_STYLES[row.tier].hex, width: row.size, height: row.size, fontSize: row.size <= 16 ? 9 : 11 }}
            >
              {TIER_SHORT[row.tier]}
            </span>
            <span>
              {row.label}
              {row.note && <span className="block text-[0.6rem] font-normal text-ink-soft">{row.note}</span>}
            </span>
          </p>
        ))}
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
