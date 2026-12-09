import { useNavigate } from 'react-router'
import { api } from '../../api'
import { Badge, Card, CardTitle } from '../../components/ui'
import { setTestMode } from '../admin/testMode'
import { tourStore } from './tourStore'

/** 管理者ツール：操作ガイドを最初から見せる（発表・説明用。テスト用の操作を画面に出してから始める） */
export function TourReplayCard() {
  const navigate = useNavigate()
  // 管理者とテスト用のアカウントだけ（ガイドはテスト用の操作を使う）
  if (!api.demo) return null
  return (
    <Card className="border-dashed bg-mikan-50">
      <CardTitle aside={<Badge tone="mikan">発表用</Badge>}>操作ガイド</CardTitle>
      <p className="text-sm">
        光る場所と「ここをタップ」で、アプリの使い方を順番に案内します。ガイドはテスト用の操作（歩数の追加・現地にいるものとしてのチェックイン）を使うので、始めると「テスト用の操作を画面に出す」もオンになります。
      </p>
      <button
        type="button"
        data-tour="tour-replay"
        onClick={() => {
          setTestMode(true)
          tourStore.start()
          navigate('/')
        }}
        className="rpg-button mt-3 w-full bg-mikan-500 text-white [text-shadow:1px_1px_0_var(--color-ink)]"
      >
        操作ガイドを最初から見る
      </button>
    </Card>
  )
}
