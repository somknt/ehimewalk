// 設定の画面：地図の現在地（使う・使わない）と、歩数計連携への入り口。
// ホームの「はじめての確認」で「あとで」を選んだ人も、ここで変えられる
import { Link } from 'react-router'
import { Badge, Card, CardTitle } from '../../components/ui'
import { requestBrowserLocation } from '../geo/locationChoice'
import { useLocationPermission } from '../geo/useLocationPermission'
import { STEP_CONNECT_PATH } from '../stepConnect/stepConnect'

export function LocationSettingsCard() {
  const location = useLocationPermission()
  const { permission } = location
  const badge =
    permission === 'granted' ? <Badge tone="leaf">使う</Badge> : permission === 'denied' ? <Badge tone="mikan">ブラウザで不許可</Badge> : <Badge tone="gray">使わない</Badge>
  return (
    <Card>
      <CardTitle aside={badge}>地図の現在地</CardTitle>
      <p className="text-sm">冒険の地図で、キャラクターが現在地に合わせて歩きます。地図を開いている間だけ使い、保存しません。</p>
      {permission === 'granted' && (
        <button type="button" onClick={location.decline} className="rpg-button mt-3 w-full bg-white">
          現在地を使わない
        </button>
      )}
      {(permission === 'ask' || permission === 'declined') && (
        <button
          type="button"
          onClick={() => {
            location.allow()
            void requestBrowserLocation()
          }}
          className="rpg-button mt-3 w-full bg-leaf-500 text-white [text-shadow:1px_1px_0_var(--color-ink)]"
        >
          現在地を使う（許可する）
        </button>
      )}
      {permission === 'denied' && (
        <p className="mt-2 rounded-lg bg-mikan-50 px-3 py-2 text-sm font-bold text-mikan-800">
          ブラウザの設定で、このサイトの位置情報が許可されていません。ブラウザの設定から許可してください。
        </p>
      )}
      {permission === 'unavailable' && <p className="mt-2 text-sm text-ink-soft">この端末・ブラウザでは位置情報を使えません。</p>}

      <Link
        to={STEP_CONNECT_PATH}
        className="mt-4 flex items-center justify-between gap-2 rounded-xl border-[3px] border-ink/20 bg-white px-3 py-2 hover:border-ink"
      >
        <span className="min-w-0">
          <span className="block font-bold">歩数計連携</span>
          <span className="block text-xs text-ink-soft">iPhone のヘルスケア・Android のヘルスコネクトから、閉じていた間の歩数を取り込む</span>
        </span>
        <span aria-hidden="true" className="font-bold">
          ›
        </span>
      </Link>
    </Card>
  )
}
