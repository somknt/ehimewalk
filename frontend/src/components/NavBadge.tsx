import { socialBadgeLabel, useSocialBadge } from '../features/friends/socialBadge'
import { useBalance } from '../hooks/useBalance'

/** マイページのアイコンに付ける点：今日のログインボーナスをまだ受け取っていないとき */
export function LoginBonusNavBadge() {
  const balanceState = useBalance()
  if (balanceState.status !== 'ready' || balanceState.balance.loginBonusClaimedToday) return null
  return (
    <>
      <span aria-hidden="true" className="absolute -top-0.5 -right-1 size-2.5 rounded-full border-2 border-white bg-mikan-600" />
      <span className="sr-only">（ログインボーナスを受け取れます）</span>
    </>
  )
}

/**
 * グローバル（地球）のアイコンに付けるしるし。届いた申請は数字、まだ見ていない応援だけなら点。
 * 親の要素（アイコンを囲む relative の要素）の右上に重ねる
 */
export function SocialNavBadge() {
  const badge = useSocialBadge()
  const label = socialBadgeLabel(badge)
  if (!label) return null
  return (
    <>
      {badge.incomingRequests > 0 ? (
        <span
          aria-hidden="true"
          className="absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full border-2 border-white bg-mikan-600 px-1 font-sans text-[0.6rem] leading-none font-bold text-white"
        >
          {badge.incomingRequests > 99 ? '99+' : badge.incomingRequests}
        </span>
      ) : (
        <span aria-hidden="true" className="absolute -top-0.5 -right-1 size-2.5 rounded-full border-2 border-white bg-mikan-600" />
      )}
      <span className="sr-only">{label}</span>
    </>
  )
}
