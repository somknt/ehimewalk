// ログインボーナス（マイページのいちばん上。1 行の小さなカード）。
// 受け取っていなければ大きめの「受け取る」ボタン、受け取ったら「受け取り済み・明日 0:00 からまた」
import { api } from '../../api'
import { CoinIcon } from '../../components/CoinBadge'
import { useAction } from '../../hooks/useAction'
import { useBalance } from '../../hooks/useBalance'
import { playSound } from '../sound/sound'

export function LoginBonusCard() {
  const balanceState = useBalance()
  const claim = useAction(async () => {
    const result = await api.claimLoginBonus()
    if (result.granted) playSound('coin')
  })
  if (balanceState.status !== 'ready') return null
  const { loginBonusClaimedToday, loginBonusAmount } = balanceState.balance
  return (
    <section
      aria-labelledby="login-bonus-title"
      data-tour="login-bonus"
      className={`rpg-card flex items-center gap-3 p-3 ${loginBonusClaimedToday ? 'bg-white' : 'bg-mikan-50'}`}
    >
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-white">
        <CoinIcon size={26} />
      </span>
      <div className="min-w-0 flex-1">
        <h2 id="login-bonus-title" className="font-pixel text-sm leading-tight whitespace-nowrap min-[400px]:text-base">
          ログインボーナス
        </h2>
        <p className="text-xs leading-snug text-ink-soft" role="status">
          {loginBonusClaimedToday ? '明日 0:00 からまた受け取れます' : `毎日 ${loginBonusAmount}コイン`}
        </p>
        {claim.error && <p className="text-xs font-bold text-red-700">{claim.error}</p>}
      </div>
      {loginBonusClaimedToday ? (
        <span className="shrink-0 rounded-full border-2 border-leaf-600 bg-leaf-50 px-2.5 py-1 text-xs font-bold text-leaf-700">受け取り済み</span>
      ) : (
        <button
          type="button"
          onClick={() => void claim.run()}
          disabled={claim.pending}
          className="rpg-button min-h-11 shrink-0 bg-mikan-500 px-3 text-white [text-shadow:1px_1px_0_var(--color-ink)] disabled:opacity-60"
        >
          {claim.pending ? '受け取り中…' : '受け取る'}
        </button>
      )}
    </section>
  )
}
