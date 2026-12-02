import { Link } from 'react-router'
import { api } from '../api'
import { NAV_ICONS } from '../components/icons'
import { PixelArt } from '../components/PixelArt'
import { ErrorMessage, LoadingCards, PageTitle } from '../components/ui'
import { AdventureZukan } from '../features/zukan/AdventureZukan'
import { useAsyncData } from '../hooks/useAsyncData'

const loadZukan = async () => {
  const [visits, inventory, small] = await Promise.all([
    api.getVisits(),
    api.getInventory(),
    // 小スポットの実績は、取れなくても図鑑は出す
    api.getSmallSpotActivity().catch(() => null),
  ])
  return { visits, owned: new Set(inventory.map((i) => i.itemId)), small }
}

/** 愛媛冒険図鑑（マイページのメニューから開く） */
export function ZukanPage() {
  const { state, reload } = useAsyncData(loadZukan)
  return (
    <div className="space-y-4">
      <Link to="/mypage" className="inline-block font-bold text-seto-700 underline">
        ← マイページへもどる
      </Link>
      <div className="flex items-center gap-3">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-white text-mikan-700">
          <PixelArt width={8} height={8} layers={[NAV_ICONS.zukan]} style={{ width: 30, height: 30 }} />
        </span>
        <PageTitle lead="訪れた大スポット・中スポットが、市町ごとに図鑑に載ります。">図鑑</PageTitle>
      </div>
      {state.status === 'loading' && <LoadingCards count={2} />}
      {state.status === 'error' && <ErrorMessage message={state.message} onRetry={reload} />}
      {state.status === 'ready' && <AdventureZukan visits={state.data.visits} ownedItemIds={state.data.owned} smallActivity={state.data.small} />}
    </div>
  )
}
