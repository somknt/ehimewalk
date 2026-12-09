import { useState } from 'react'
import { api, type CheerReaction } from '../../api'
import { useAction } from '../../hooks/useAction'
import { playSound } from '../sound/sound'
import { CHEERS, cheerLabel } from './friendRules'

/**
 * フレンドへの応援ボタン。今日あと何回送れるかを出し、上限に達したら押せなくする。
 * sentToday：今日この相手に送った回数（親が持つ）。onSent：送ったあとに呼ぶ（親が回数を 1 増やす）
 */
export function CheerButtons({
  userId,
  sentToday,
  limit,
  onSent,
}: {
  userId: string
  sentToday: number
  limit: number
  onSent?: (userId: string, reaction: CheerReaction) => void
}) {
  const [last, setLast] = useState<CheerReaction | null>(null)
  const send = useAction(async (reaction: CheerReaction) => {
    await api.sendCheer(userId, reaction)
    playSound('cheer')
    setLast(reaction)
    onSent?.(userId, reaction)
  })
  const remaining = Math.max(0, limit - sentToday)
  return (
    <div>
      <div className="flex flex-wrap items-center gap-1.5">
        {CHEERS.map((cheer) => (
          <button
            key={cheer.id}
            type="button"
            onClick={() => void send.run(cheer.id)}
            disabled={send.pending || remaining === 0}
            className="min-h-10 rounded-full border-2 border-ink bg-white px-3 text-sm disabled:border-ink/30 disabled:text-ink-soft disabled:opacity-60"
          >
            {cheer.label}
          </button>
        ))}
      </div>
      <p className="mt-1 text-xs text-ink-soft" aria-live="polite">
        {last && <span className="mr-1 font-bold text-leaf-700">「{cheerLabel(last)}」を送りました。</span>}
        {remaining > 0 ? `今日あと${remaining}回送れます` : `今日の応援は送りきりました（1日${limit}回まで）`}
      </p>
      {send.error && (
        <p role="alert" className="mt-1 text-sm text-red-700">
          {send.error}
        </p>
      )}
    </div>
  )
}
