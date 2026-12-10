import { Link } from 'react-router'
import { api } from '../api'
import { Card, ErrorMessage, LoadingCards, PageTitle } from '../components/ui'
import { GachaLineup } from '../features/gacha/GachaLineup'
import { useAsyncData } from '../hooks/useAsyncData'

async function loadOwned(): Promise<ReadonlySet<string>> {
  const inventory = await api.getInventory()
  return new Set(inventory.map((i) => i.itemId))
}

/** 排出アイテム：ガチャで出るアイテムの一覧（ガチャの画面の「排出アイテムを見る」から開く） */
export function GachaLineupPage() {
  const { state, reload } = useAsyncData(loadOwned)
  return (
    <div className="space-y-4">
      <Link to="/gacha" className="inline-flex min-h-11 items-center font-bold text-seto-700 underline">
        ← ガチャにもどる
      </Link>
      <PageTitle>排出アイテム</PageTitle>
      {state.status === 'loading' && <LoadingCards count={2} />}
      {state.status === 'error' && <ErrorMessage message={state.message} onRetry={reload} />}
      {state.status === 'ready' && (
        <Card tour="gacha-lineup">
          <GachaLineup owned={state.data} />
        </Card>
      )}
    </div>
  )
}
