// AI 観光ガイド（スポットの画面の「AIガイド」タブ）。登録情報（情報源つき）だけを AI に渡して、旅行者向けに紹介してもらう。
// - 回数は AI 散策クエストと別に、1 人 1 日 5 回。残りの回数を、いつも見出しの横に出す
// - 答えはこの端末に保存する（最近のガイド・お気に入り）。保存したガイドは、回数を使わずにすぐ出す
// - AI を使えないとき（回数切れ・未接続・通信の失敗）は、登録情報をそのまま出す
import { useEffect, useState, useSyncExternalStore } from 'react'
import { Link } from 'react-router'
import { api, type SpotGuide } from '../../api'
import { AiQuestError, aiGuideClient, type AiGuide } from '../../api/aiQuestClient'
import { Badge, Card, CardTitle } from '../../components/ui'
import { StarButton } from '../ai/StarButton'
import { playSound } from '../sound/sound'
import { aiGuideHistory, MAX_FAVORITE_GUIDES } from './aiGuideHistory'

type Status = { remaining: number; dailyLimit: number } | 'unavailable' | null

/** AI を呼べる環境か・今日の残りの回数（開発中は backend へ中継する。公開版は AI の設定が済んでいるときだけ） */
function useGuideStatus(): [Status, (s: Status) => void] {
  const [status, setStatus] = useState<Status>(null)
  useEffect(() => {
    let alive = true
    aiGuideClient.getStatus().then(
      (s) => alive && setStatus(s.configured ? { remaining: s.remainingToday, dailyLimit: s.dailyLimit } : 'unavailable'),
      () => alive && setStatus('unavailable'),
    )
    return () => {
      alive = false
    }
  }, [])
  return [status, setStatus]
}

const formatSavedAt = (iso: string) =>
  new Intl.DateTimeFormat('ja-JP', { timeZone: 'Asia/Tokyo', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(
    new Date(iso),
  )

function Sections({ sections }: { sections: { heading: string; body: string | null }[] }) {
  return (
    <div className="space-y-3">
      {sections.map((section) => (
        <section key={section.heading}>
          <h3 className="font-bold">{section.heading}</h3>
          <p className={section.body ? '' : 'text-sm text-ink-soft'}>{section.body ?? '登録情報がありません。'}</p>
        </section>
      ))}
    </div>
  )
}

function Sources({ sources }: { sources: { label: string; url: string }[] }) {
  if (sources.length === 0) return null
  return (
    <div>
      <h3 className="text-sm font-bold">情報源</h3>
      <ul className="list-disc pl-5 text-xs">
        {sources.map((s) => (
          <li key={s.url}>
            <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-seto-700 underline">
              {s.label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** 見出しの横：今日の残りの回数（AI 散策プランと同じ形） */
function RemainingBadge({ status }: { status: Status }) {
  if (status === 'unavailable') return <Badge tone="gray">AI未接続</Badge>
  return (
    <span className="rounded-full border-2 border-ink bg-mikan-100 px-2.5 py-0.5 text-sm font-bold whitespace-nowrap" aria-live="polite">
      今日あと {status?.remaining ?? '—'} 回{status ? ` / ${status.dailyLimit}回` : ''}
    </span>
  )
}

export function AiGuideCard({ spotId, autoAsk = false }: { spotId: string; autoAsk?: boolean }) {
  const [status, setStatus] = useGuideStatus()
  const history = useSyncExternalStore(aiGuideHistory.subscribe, aiGuideHistory.getSnapshot)
  const saved = history.favorites.find((g) => g.spotId === spotId) ?? history.recent.find((g) => g.spotId === spotId)
  const favorite = history.favorites.some((g) => g.spotId === spotId)
  // いま聞いた答え（なければ保存したガイドを出す）
  const [fresh, setFresh] = useState<{ guide: AiGuide; cached: boolean } | null>(null)
  const [registered, setRegistered] = useState<SpotGuide | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const aiGuide = fresh?.guide ?? saved ?? null

  const showRegistered = async () => setRegistered(await api.getSpotGuide(spotId))

  const ask = async () => {
    setError(null)
    setMessage(null)
    setPending(true)
    try {
      if (status === 'unavailable') {
        await showRegistered()
        return
      }
      const res = await aiGuideClient.generate(spotId)
      aiGuideHistory.addRecent(res.guide)
      setFresh({ guide: res.guide, cached: res.cached })
      setRegistered(null)
      setStatus({ remaining: res.remainingToday, dailyLimit: res.dailyLimit })
      playSound('ai')
    } catch (e) {
      // AI を使えなかったときは、理由を出して、登録情報をそのまま見せる
      setError(e instanceof AiQuestError ? e.message : 'AIガイドを作れませんでした。')
      if (e instanceof AiQuestError && e.remainingToday !== undefined && status && status !== 'unavailable') {
        setStatus({ ...status, remaining: e.remainingToday })
      }
      if (!aiGuide) await showRegistered().catch(() => undefined)
    } finally {
      setPending(false)
    }
  }

  // 地図の「AI観光ガイド」から来たとき（?guide=1）は、保存したガイドがなければ、すぐに聞く
  const [autoAsked, setAutoAsked] = useState(false)
  useEffect(() => {
    if (!autoAsk || autoAsked || status === null || saved) return
    setAutoAsked(true)
    void ask()
    // ask は status を読むので、status が決まってから 1 回だけ呼ぶ
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoAsk, autoAsked, status, saved])

  const toggleFavorite = () => {
    if (!aiGuide) return
    const result = aiGuideHistory.toggleFavorite(aiGuide)
    setMessage(
      result === 'full'
        ? `お気に入りは${MAX_FAVORITE_GUIDES}件までです。どれかの ★ を外してから保存してください。`
        : result === 'added'
          ? 'お気に入りに保存しました。'
          : 'お気に入りから外しました。',
    )
  }

  const ai = status !== 'unavailable'
  const outOfQuota = status !== null && status !== 'unavailable' && status.remaining === 0

  return (
    <div data-tour="ai-guide">
      <Card className="bg-seto-50">
        <CardTitle aside={<RemainingBadge status={status} />}>
          <span className="inline-flex items-center gap-1.5">
            <span className="rounded-md border-2 border-ink bg-white px-1 font-pixel text-xs">AI</span>
            AI観光ガイド
          </span>
        </CardTitle>

        {aiGuide ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="flex flex-wrap items-center gap-1">
                <Badge tone={aiGuide.generatedBy === 'bedrock' ? 'leaf' : 'gray'}>{aiGuide.generatedBy === 'bedrock' ? 'AI' : 'AI（モック）'}</Badge>
                <span className="text-xs text-ink-soft">
                  {fresh ? (fresh.cached ? '少し前の答え（回数は減っていません）' : 'いま聞いた答え') : `保存したガイド・${formatSavedAt(aiGuide.createdAt)}`}
                </span>
              </span>
              <StarButton favorite={favorite} onClick={toggleFavorite} />
            </div>
            {message && (
              <p role="status" className="text-sm font-bold text-mikan-800">
                {message}
              </p>
            )}
            <p className="font-bold">{aiGuide.intro}</p>
            <Sections sections={aiGuide.sections} />
            <Sources sources={aiGuide.sources} />
            <p className="text-xs text-ink-soft">AIが登録情報だけをもとにまとめました。登録情報にないことは書きません。この端末に保存しています。</p>
            {!fresh && ai && (
              <button
                type="button"
                onClick={() => void ask()}
                disabled={pending || outOfQuota || status === null}
                className="rpg-button w-full bg-white text-base disabled:opacity-60"
              >
                {pending ? 'AIが調べています…' : 'AIにもう一度聞く（1回使います）'}
              </button>
            )}
          </div>
        ) : registered ? (
          <div className="space-y-3">
            <Badge tone="gray">登録情報</Badge>
            <Sections sections={registered.sections} />
            <Sources sources={registered.sources} />
            <p className="text-xs text-ink-soft">登録している情報をそのまま表示しています。</p>
          </div>
        ) : (
          <>
            <p className="text-sm">
              {ai
                ? 'AIが、登録している情報（情報源つき）をもとに、このスポットを紹介します。登録情報にないことは答えません。答えはこの端末に保存されます。'
                : 'いまはAIにつながらないため、登録している情報（情報源つき）をそのまま紹介します。'}
            </p>
            <button
              type="button"
              onClick={() => void ask()}
              disabled={pending || status === null || outOfQuota}
              className="rpg-button mt-3 w-full bg-seto-400 disabled:opacity-60"
            >
              {pending ? 'AIが調べています…' : ai ? 'AIガイドに聞く' : 'ガイドを見る'}
            </button>
            {outOfQuota && (
              <p className="mt-2 text-sm font-bold text-mikan-800">今日の回数を使い切りました。保存したガイドは、いつでも見られます。</p>
            )}
          </>
        )}
        {error && (
          <p role="alert" className="mt-2 text-sm font-bold text-red-700">
            {error}
          </p>
        )}
        <Link to="/adventure?sheet=spots&for=guide&view=saved" className="mt-3 inline-block text-sm font-bold text-seto-700 underline">
          保存したガイド（最近・お気に入り）を見る
        </Link>
      </Card>
    </div>
  )
}
