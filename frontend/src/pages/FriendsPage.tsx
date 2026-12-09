// フレンド（グローバルの画面の「フレンド」タブ）。上から、まとめ → 検索 → 届いた申請 → フレンド → 届いた応援 → ブロック中
// データはグローバルの画面がまとめて持ち、操作の結果（FriendsData）を onChange で返す
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { api, type CheerReaction, type FriendCandidate, type FriendEntry, type FriendsData } from '../api'
import { Badge, Card, CardTitle } from '../components/ui'
import { CharacterAvatar } from '../features/character/CharacterAvatar'
import { CheerButtons } from '../features/friends/CheerButtons'
import { cheerLabel, confirmBlock, DEFAULT_CHEER_LIMIT } from '../features/friends/friendRules'
import { playSound } from '../features/sound/sound'
import { useAction } from '../hooks/useAction'
import { usePopover } from '../hooks/usePopover'

const formatDate = (iso: string) =>
  new Intl.DateTimeFormat('ja-JP', { timeZone: 'Asia/Tokyo', month: 'numeric', day: 'numeric' }).format(new Date(iso))
const formatDateTime = (iso: string) =>
  new Intl.DateTimeFormat('ja-JP', { timeZone: 'Asia/Tokyo', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(
    new Date(iso),
  )

/** 4 文字ずつに区切って読みやすくする（例：ABCD-EFGH） */
const formatCode = (code: string) => `${code.slice(0, 4)}-${code.slice(4)}`

/** 上のまとめ（今週の歩数・全ユーザーでの順位・フレンドの数） */
export interface GlobalSummaryData {
  weeklySteps: number
  /** 全ユーザーでの順位の表示（例：「12位」「352位相当」。分からなければ「—」） */
  rankLabel: string
}

function Person({ name, title, character, children }: { name: string; title: string; character: FriendEntry['character']; children?: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3">
      <CharacterAvatar character={character} scale={3} showPet={false} className="h-16 w-12 shrink-0 rounded-lg border-2 border-ink/20" />
      <div className="min-w-0 flex-1">
        <p className="font-bold break-all">{name}</p>
        <p className="text-sm text-ink-soft">{title}</p>
        {children}
      </div>
    </div>
  )
}

/** フレンドの画面のヘッダー：今週の歩数・全ユーザーでの順位・フレンドの数を 1 行で */
function SummaryHeader({ summary, friendCount, limit }: { summary: GlobalSummaryData | null; friendCount: number; limit: number }) {
  const items = [
    { label: '今週の歩数', value: summary ? `${summary.weeklySteps.toLocaleString('ja-JP')}歩` : '—' },
    { label: '全ユーザーで', value: summary?.rankLabel ?? '—' },
    { label: 'フレンド', value: `${friendCount}`, unit: ` / ${limit}人` },
  ]
  return (
    <dl
      aria-label="今週のまとめ"
      className="grid grid-cols-3 divide-x-2 divide-ink/15 rounded-xl border-[3px] border-ink bg-white shadow-[0_3px_0_0_var(--color-ink)]"
    >
      {items.map((item) => (
        <div key={item.label} className="px-2 py-1.5 text-center">
          <dt className="text-[0.7rem] text-ink-soft">{item.label}</dt>
          <dd className="font-pixel text-base leading-tight break-all min-[400px]:text-lg">
            {item.value}
            {item.unit && <span className="text-xs">{item.unit}</span>}
          </dd>
        </div>
      ))}
    </dl>
  )
}

/** 自分のフレンドID：小さなボタンを押すと、ウィンドウでIDとコピー・共有を出す */
function MyIdButton({ code }: { code: string }) {
  const { open: popoverOpen, rootRef: popoverRoot, triggerRef: popoverTrigger, triggerProps: popoverTriggerProps, panelProps: popoverPanelProps } = usePopover()
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(formatCode(code))
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }
  const share = async () => {
    try {
      await navigator.share({ title: 'EhimeWalk', text: `EhimeWalk でフレンドになろう！フレンドID：${formatCode(code)}` })
    } catch {
      // 共有を取りやめた場合など
    }
  }
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function'
  return (
    <div ref={popoverRoot} className="relative shrink-0">
      <button ref={popoverTrigger} {...popoverTriggerProps} className="rpg-button min-h-12 bg-mikan-50 px-3 text-sm" data-tour="friend-my-id">
        自分のID
      </button>
      {popoverOpen && (
        <div
          {...popoverPanelProps}
          role="dialog"
          aria-label="あなたのフレンドID"
          className="absolute top-full right-0 z-40 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl border-[3px] border-ink bg-white p-3 shadow-[0_4px_0_0_var(--color-ink)]"
        >
          <p className="text-xs font-bold text-ink-soft">あなたのフレンドID</p>
          <p className="mt-1 text-center font-pixel text-2xl tracking-widest" aria-label={`フレンドID ${code.split('').join(' ')}`}>
            {formatCode(code)}
          </p>
          <div className="mt-2 grid gap-2" style={{ gridTemplateColumns: canShare ? '1fr 1fr' : '1fr' }}>
            <button type="button" onClick={() => void copy()} className="rpg-button min-h-10 bg-white text-sm">
              {copied ? 'コピーしました' : 'コピー'}
            </button>
            {canShare && (
              <button type="button" onClick={() => void share()} className="rpg-button min-h-10 bg-white text-sm">
                共有
              </button>
            )}
          </div>
          <p className="mt-2 text-[0.7rem] leading-snug text-ink-soft">
            このIDはずっと変わりません。フレンドには名前・見た目・称号・週間歩数が見えます。位置情報や訪れた場所は見えません。
          </p>
        </div>
      )}
    </div>
  )
}

function SearchCard({ data, onChange }: { data: FriendsData; onChange: (data: FriendsData) => void }) {
  const [code, setCode] = useState('')
  const [candidate, setCandidate] = useState<FriendCandidate | null | undefined>(undefined)
  const [message, setMessage] = useState<string | null>(null)
  const search = useAction(async (value: string) => {
    setMessage(null)
    setCandidate(await api.findUserByFriendCode(value))
  })
  const request = useAction(async () => {
    const next = await api.sendFriendRequest(code)
    onChange(next)
    const becameFriend = next.friends.some((f) => f.userId === candidate?.userId)
    playSound('friend')
    setMessage(becameFriend ? 'フレンドになりました！' : 'フレンド申請を送りました。相手が承認するとフレンドになります。')
    setCandidate(undefined)
    setCode('')
  })
  const unblock = useAction(async (userId: string) => {
    onChange(await api.unblockUser(userId))
    setCandidate((c) => (c ? { ...c, relation: 'none' } : c))
  })
  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    void search.run(code)
  }
  const error = search.error ?? request.error ?? unblock.error
  const relationLabel: Record<Exclude<FriendCandidate['relation'], 'none' | 'pending_received' | 'blocked'>, string> = {
    self: 'あなたのフレンドIDです',
    friend: 'すでにフレンドです',
    pending_sent: '申請中です（相手の承認待ち）',
  }

  return (
    <Card tour="friend-add" className="p-3">
      {/* 検索欄と「探す」はひとまとまり。せまい画面では「自分のID」が次の行（右寄せ）に回る */}
      <form onSubmit={onSubmit} className="flex flex-wrap items-center gap-2" role="search" aria-label="フレンドを探す">
        <div className="flex min-w-[13rem] flex-1 items-center gap-2">
          <label className="min-w-0 flex-1">
            <span className="sr-only">友だちのフレンドID</span>
            <input
              type="text"
              inputMode="text"
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              enterKeyHint="search"
              maxLength={9}
              placeholder="フレンドIDで探す"
              value={code}
              onChange={(e) => {
                setCode(e.target.value)
                setCandidate(undefined)
              }}
              className="block min-h-12 w-full rounded-xl border-[3px] border-ink bg-white px-3 font-pixel text-lg tracking-widest uppercase placeholder:font-sans placeholder:text-base placeholder:tracking-normal placeholder:normal-case"
            />
          </label>
          <button type="submit" disabled={search.pending || code.trim().length === 0} className="rpg-button min-h-12 shrink-0 bg-seto-400 px-3 disabled:opacity-60">
            探す
          </button>
        </div>
        <div className="ml-auto">
          <MyIdButton code={data.myFriendCode} />
        </div>
      </form>

      {error && (
        <p role="alert" className="mt-2 text-sm font-bold text-red-700">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="mt-2 text-sm font-bold text-leaf-700">
          {message}
        </p>
      )}
      {candidate === null && (
        <p role="status" className="mt-3 rounded-xl bg-cream p-3 text-sm">
          このフレンドIDのユーザーは見つかりませんでした。IDを確かめてください。
        </p>
      )}
      {candidate && (
        <div className="mt-3 rounded-xl border-[3px] border-ink/20 bg-white p-3" aria-live="polite">
          <Person name={candidate.username} title={candidate.title} character={candidate.character} />
          {candidate.relation === 'none' || candidate.relation === 'pending_received' ? (
            <button
              type="button"
              onClick={() => void request.run()}
              disabled={request.pending}
              className="rpg-button mt-3 w-full bg-mikan-500 text-white [text-shadow:1px_1px_0_var(--color-ink)] disabled:opacity-60"
            >
              {candidate.relation === 'pending_received' ? '申請を承認してフレンドになる' : 'フレンド申請を送る'}
            </button>
          ) : candidate.relation === 'blocked' ? (
            <div className="mt-2">
              <p className="text-sm font-bold text-ink-soft">ブロック中のユーザーです</p>
              <button type="button" onClick={() => void unblock.run(candidate.userId)} disabled={unblock.pending} className="rpg-button mt-2 w-full bg-white text-base">
                ブロックを解除する
              </button>
            </div>
          ) : (
            <p className="mt-2 text-sm font-bold text-ink-soft">{relationLabel[candidate.relation]}</p>
          )}
        </div>
      )}

      {data.sampleCodes.length > 0 && (
        <details className="mt-2 text-sm">
          <summary className="cursor-pointer py-1 font-bold text-seto-700">試しに使えるフレンドID（モック）</summary>
          <p className="mt-1 text-xs text-ink-soft">いまはAWS未接続のため、架空のサンプルユーザーとフレンドになれます。申請すると、数秒後に承認されます。</p>
          <ul className="mt-2 space-y-1">
            {data.sampleCodes.map((sample) => (
              <li key={sample.friendCode}>
                <button
                  type="button"
                  onClick={() => {
                    setCode(sample.friendCode)
                    void search.run(sample.friendCode)
                  }}
                  className="flex min-h-10 w-full items-center justify-between gap-2 rounded-lg bg-cream px-3 text-left"
                >
                  <span>{sample.username}</span>
                  <span className="font-pixel tracking-widest">{formatCode(sample.friendCode)}</span>
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </Card>
  )
}

function RequestsCard({ data, onChange }: { data: FriendsData; onChange: (data: FriendsData) => void }) {
  const respond = useAction(async (userId: string, accept: boolean) => {
    onChange(await api.respondFriendRequest(userId, accept))
    if (accept) playSound('friend')
  })
  const cancel = useAction(async (userId: string) => onChange(await api.removeFriend(userId)))
  const block = useAction(async (userId: string) => onChange(await api.blockUser(userId)))
  if (data.incoming.length === 0 && data.outgoing.length === 0) return null
  const error = respond.error ?? cancel.error ?? block.error
  const busy = respond.pending || block.pending

  return (
    <Card>
      <CardTitle aside={data.incoming.length > 0 ? <Badge tone="mikan">{data.incoming.length}件</Badge> : undefined}>フレンド申請</CardTitle>
      {data.incoming.length > 0 && (
        <ul className="space-y-2" aria-label="届いた申請">
          {data.incoming.map((entry) => (
            <li key={entry.userId} className="rounded-xl border-[3px] border-mikan-500 bg-mikan-50 p-3">
              <Person name={entry.username} title={entry.title} character={entry.character}>
                <p className="text-xs text-ink-soft">{formatDate(entry.since)}に届きました</p>
              </Person>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => void respond.run(entry.userId, true)}
                  disabled={busy}
                  className="rpg-button bg-leaf-500 text-base text-white [text-shadow:1px_1px_0_var(--color-ink)] disabled:opacity-60"
                >
                  承認する
                </button>
                <button type="button" onClick={() => void respond.run(entry.userId, false)} disabled={busy} className="rpg-button bg-white text-base disabled:opacity-60">
                  見送る
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (confirmBlock(entry.username)) void block.run(entry.userId)
                }}
                disabled={busy}
                className="mt-2 min-h-10 text-sm font-bold text-ink-soft underline"
              >
                この人をブロックする
              </button>
            </li>
          ))}
        </ul>
      )}
      {data.outgoing.length > 0 && (
        <>
          <h3 className={`mb-2 text-sm font-bold ${data.incoming.length > 0 ? 'mt-4' : ''}`}>送った申請（承認待ち）</h3>
          <ul className="space-y-2">
            {data.outgoing.map((entry) => (
              <li key={entry.userId} className="flex items-center gap-2 rounded-xl border-2 border-ink/15 bg-white p-3">
                <Person name={entry.username} title={entry.title} character={entry.character}>
                  <p className="text-xs text-ink-soft">{formatDate(entry.since)}に申請</p>
                </Person>
                <button type="button" onClick={() => void cancel.run(entry.userId)} disabled={cancel.pending} className="min-h-10 shrink-0 text-sm font-bold text-ink-soft underline">
                  取り消す
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm font-bold text-red-700">
          {error}
        </p>
      )}
    </Card>
  )
}

/** フレンドの行の「…」：解除・ブロック */
function FriendMenu({ entry, onRemove, onBlock, disabled }: { entry: FriendEntry; onRemove: () => void; onBlock: () => void; disabled: boolean }) {
  const { open: popoverOpen, close: closePopover, rootRef: popoverRoot, triggerRef: popoverTrigger, triggerProps: popoverTriggerProps, panelProps: popoverPanelProps } = usePopover()
  return (
    <div ref={popoverRoot} className="relative shrink-0">
      <button
        ref={popoverTrigger} {...popoverTriggerProps}
        aria-label={`${entry.username}さんのメニュー`}
        className="flex size-10 items-center justify-center rounded-full border-2 border-ink/20 bg-white text-lg font-bold text-ink-soft"
      >
        …
      </button>
      {popoverOpen && (
        <div
          {...popoverPanelProps}
          role="menu"
          className="absolute top-full right-0 z-40 mt-1 w-40 overflow-hidden rounded-xl border-[3px] border-ink bg-white shadow-[0_4px_0_0_var(--color-ink)]"
        >
          <button
            type="button"
            role="menuitem"
            disabled={disabled}
            onClick={() => {
              closePopover(false)
              onRemove()
            }}
            className="block min-h-11 w-full px-3 text-left text-sm font-bold hover:bg-cream"
          >
            フレンドを解除
          </button>
          <button
            type="button"
            role="menuitem"
            disabled={disabled}
            onClick={() => {
              closePopover(false)
              onBlock()
            }}
            className="block min-h-11 w-full border-t-2 border-ink/10 px-3 text-left text-sm font-bold text-red-700 hover:bg-red-50"
          >
            ブロック
          </button>
        </div>
      )}
    </div>
  )
}

function FriendListCard({
  data,
  onChange,
  onCheered,
}: {
  data: FriendsData
  onChange: (data: FriendsData) => void
  onCheered: (userId: string, reaction: CheerReaction) => void
}) {
  const remove = useAction(async (userId: string) => onChange(await api.removeFriend(userId)))
  const block = useAction(async (userId: string) => onChange(await api.blockUser(userId)))
  const limit = data.cheerLimit ?? DEFAULT_CHEER_LIMIT
  const error = remove.error ?? block.error

  return (
    <Card>
      <CardTitle aside={<span className="font-pixel">{data.friends.length} / {data.limit}</span>}>フレンド</CardTitle>
      {data.friends.length === 0 ? (
        <p className="rounded-xl bg-cream p-4 text-center text-ink-soft">まだフレンドがいません。上の検索欄にフレンドIDを入れて、友だちを追加しよう！</p>
      ) : (
        <ul className="space-y-2" aria-label="フレンド一覧">
          {data.friends.map((entry) => (
            <li key={entry.userId} className="rounded-xl border-[3px] border-ink/15 bg-white p-3">
              <div className="flex items-start gap-2">
                <Person name={entry.username} title={entry.title} character={entry.character}>
                  <p className="text-sm">
                    今週 <span className="font-pixel text-lg">{(entry.weeklySteps ?? 0).toLocaleString('ja-JP')}</span> 歩
                  </p>
                  {entry.isSample && <span className="text-xs text-ink-soft">サンプル</span>}
                </Person>
                <FriendMenu
                  entry={entry}
                  disabled={remove.pending || block.pending}
                  onRemove={() => {
                    if (window.confirm(`${entry.username}さんとのフレンドを解除しますか？`)) void remove.run(entry.userId)
                  }}
                  onBlock={() => {
                    if (confirmBlock(entry.username)) void block.run(entry.userId)
                  }}
                />
              </div>
              <div className="mt-2 border-t border-ink/10 pt-2">
                <CheerButtons userId={entry.userId} sentToday={entry.cheersToday ?? 0} limit={limit} onSent={onCheered} />
                <p className="mt-1 text-xs text-ink-soft">
                  {formatDate(entry.since)}からフレンド{entry.cheersSent > 0 && `・これまでに応援 ${entry.cheersSent}回`}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm font-bold text-red-700">
          {error}
        </p>
      )}
    </Card>
  )
}

/** 届いた応援（直近 7 日）。この画面で見たら「見た」ことにする（しるしを消す） */
// onSeen：見たことを親に伝える（親のデータの unseenCheers を 0 にして、しるしが戻らないようにする）。
// この画面を開いている間は、NEW の印はそのまま残す
function ReceivedCheersCard({ data, onSeen }: { data: FriendsData; onSeen: () => void }) {
  const cheers = data.receivedCheers ?? []
  const unseen = data.unseenCheers ?? 0
  const newCount = cheers.filter((c) => !c.seen).length
  const marked = useRef<string | null>(null)
  const newest = cheers[0]?.cheerId ?? null
  useEffect(() => {
    if (unseen === 0 || newest === null || marked.current === newest) return
    marked.current = newest
    onSeen()
    void api.markCheersSeen().catch(() => {
      // 記録に失敗しても、次に開いたときにもう一度「新しい応援」として出るだけ
    })
  }, [unseen, newest, onSeen])

  return (
    <Card>
      <CardTitle aside={newCount > 0 ? <Badge tone="mikan">新しい応援 {newCount}件</Badge> : undefined}>届いた応援</CardTitle>
      {cheers.length === 0 ? (
        <p className="rounded-xl bg-cream p-3 text-center text-sm text-ink-soft">この7日間に届いた応援はまだありません。</p>
      ) : (
        <ul className="space-y-1.5" aria-label="届いた応援">
          {cheers.map((cheer) => (
            <li key={cheer.cheerId} className={`flex items-start gap-2 rounded-lg px-3 py-2 ${cheer.seen ? 'bg-cream' : 'bg-mikan-50 ring-2 ring-mikan-400'}`}>
              <p className="min-w-0 flex-1 text-sm">
                <span className="font-bold break-all">{cheer.fromUsername}</span>さんから「{cheerLabel(cheer.reaction)}」が届きました
                <span className="block text-xs text-ink-soft">{formatDateTime(cheer.sentAt)}</span>
              </p>
              {!cheer.seen && (
                <span className="shrink-0 rounded-full bg-mikan-600 px-1.5 py-0.5 text-[0.65rem] font-bold text-white">NEW</span>
              )}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-2 text-xs text-ink-soft">この7日間に届いた応援を、新しい順に出しています。</p>
    </Card>
  )
}

function BlockedCard({ data, onChange }: { data: FriendsData; onChange: (data: FriendsData) => void }) {
  const unblock = useAction(async (userId: string) => onChange(await api.unblockUser(userId)))
  const blocked = data.blocked ?? []
  if (blocked.length === 0) return null
  return (
    <details className="rpg-card p-4">
      <summary className="cursor-pointer font-bold">ブロック中のユーザー（{blocked.length}人）</summary>
      <ul className="mt-3 space-y-2">
        {blocked.map((user) => (
          <li key={user.userId} className="flex items-center gap-2 rounded-xl border-2 border-ink/15 bg-white p-2">
            <Person name={user.username} title={user.title} character={user.character}>
              <p className="text-xs text-ink-soft">{formatDate(user.blockedAt)}にブロック</p>
            </Person>
            <button type="button" onClick={() => void unblock.run(user.userId)} disabled={unblock.pending} className="rpg-button min-h-10 shrink-0 bg-white px-2 text-sm">
              解除
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-ink-soft">解除しても、フレンドには戻りません。もう一度フレンドになるときは、申請し直してください。</p>
      {unblock.error && (
        <p role="alert" className="mt-2 text-sm font-bold text-red-700">
          {unblock.error}
        </p>
      )}
    </details>
  )
}

/** フレンド（グローバルの画面の中に出す） */
export function FriendsPage({
  data,
  summary,
  onChange,
  onCheered,
  onCheersSeen,
}: {
  data: FriendsData
  summary: GlobalSummaryData | null
  onChange: (data: FriendsData) => void
  onCheered: (userId: string, reaction: CheerReaction) => void
  /** 届いた応援を見たとき（親のデータの「まだ見ていない数」を 0 にする） */
  onCheersSeen: () => void
}) {
  return (
    <div className="space-y-4">
      <SummaryHeader summary={summary} friendCount={data.friends.length} limit={data.limit} />
      <SearchCard data={data} onChange={onChange} />
      <RequestsCard data={data} onChange={onChange} />
      <FriendListCard data={data} onChange={onChange} onCheered={onCheered} />
      <ReceivedCheersCard data={data} onSeen={onCheersSeen} />
      <BlockedCard data={data} onChange={onChange} />
    </div>
  )
}
