// AI 観光ガイド（スポットの画面）。登録情報（情報源つき）だけを AI に渡して、旅行者向けに紹介してもらう。
// 回数は AI 散策クエストと別に、1 人 1 日 5 回。AI を使えないとき（回数切れ・未接続・通信の失敗）は、
// 登録情報をそのまま出す（いままでの表示）
import { useEffect, useRef, useState } from 'react'
import { api, type SpotGuide } from '../../api'
import { AiQuestError, aiGuideClient, type AiGuide } from '../../api/aiQuestClient'
import { Badge, Card, CardTitle } from '../../components/ui'

type Shown = { kind: 'ai'; guide: AiGuide; remaining: number; dailyLimit: number; cached: boolean } | { kind: 'registered'; guide: SpotGuide }

/** AI を呼べる環境か（開発中は backend へ中継する。公開版は AI の設定が済んでいるときだけ） */
function useGuideStatus() {
  const [status, setStatus] = useState<{ remaining: number; dailyLimit: number } | null | 'unavailable'>(null)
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
  return status
}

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

export function AiGuideCard({ spotId, autoAsk = false }: { spotId: string; autoAsk?: boolean }) {
  const status = useGuideStatus()
  const [shown, setShown] = useState<Shown | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const cardRef = useRef<HTMLDivElement>(null)

  const showRegistered = async () => {
    setShown({ kind: 'registered', guide: await api.getSpotGuide(spotId) })
  }

  const ask = async () => {
    setError(null)
    setPending(true)
    try {
      if (status === 'unavailable') {
        await showRegistered()
        return
      }
      const res = await aiGuideClient.generate(spotId)
      setShown({ kind: 'ai', guide: res.guide, remaining: res.remainingToday, dailyLimit: res.dailyLimit, cached: res.cached })
    } catch (e) {
      // AI を使えなかったときは、理由を出して、登録情報をそのまま見せる
      setError(e instanceof AiQuestError ? e.message : 'AIガイドを作れませんでした。')
      await showRegistered().catch(() => undefined)
    } finally {
      setPending(false)
    }
  }

  // 地図の「AI観光ガイド」から来たとき（?guide=1）は、すぐに聞いて、ここまでスクロールする
  const asked = useRef(false)
  useEffect(() => {
    if (!autoAsk || asked.current || status === null) return
    asked.current = true
    cardRef.current?.scrollIntoView({ block: 'start' })
    void ask()
    // ask は status を読むので、status が決まってから 1 回だけ呼ぶ
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoAsk, status])

  // 答えが出たら、もう一度ガイドの欄まで動かす（上の欄があとから読み込まれて、位置がずれるため）
  // なめらかに動かすと、途中で止まることがあるため、描き終わってからすぐに動かす
  // 上の欄（訪問の記録など）があとから読み込まれて長さが変わるので、少しの間、何回か合わせる。
  // 利用者が自分でスクロールしたら、それ以上は動かさない
  useEffect(() => {
    if (!autoAsk || !shown) return
    let userScrolled = false
    const stop = () => {
      userScrolled = true
    }
    window.addEventListener('wheel', stop, { passive: true })
    window.addEventListener('touchmove', stop, { passive: true })
    const timers = [50, 400, 1000].map((ms) =>
      setTimeout(() => {
        if (!userScrolled) cardRef.current?.scrollIntoView({ block: 'start' })
      }, ms),
    )
    return () => {
      timers.forEach(clearTimeout)
      window.removeEventListener('wheel', stop)
      window.removeEventListener('touchmove', stop)
    }
  }, [autoAsk, shown])

  const ai = status !== 'unavailable'
  const remainingText =
    shown?.kind === 'ai'
      ? `今日あと${shown.remaining}回（1日${shown.dailyLimit}回）`
      : status && status !== 'unavailable'
        ? `今日あと${status.remaining}回（1日${status.dailyLimit}回）`
        : null
  const badge =
    shown?.kind === 'ai' ? (
      <Badge tone={shown.guide.generatedBy === 'bedrock' ? 'leaf' : 'gray'}>{shown.guide.generatedBy === 'bedrock' ? 'AI' : 'AI（モック）'}</Badge>
    ) : shown?.kind === 'registered' ? (
      <Badge tone="gray">登録情報</Badge>
    ) : ai ? (
      <Badge tone="seto">AI</Badge>
    ) : undefined

  return (
    <div ref={cardRef} className="scroll-mt-24" data-tour="ai-guide">
      <Card className="bg-seto-50">
        <CardTitle aside={badge}>AI観光ガイド</CardTitle>
        {!shown ? (
          <>
            <p className="text-sm">
              {ai
                ? 'AIが、登録している情報（情報源つき）をもとに、このスポットを紹介します。登録情報にないことは答えません。'
                : 'いまはAIにつながらないため、登録している情報（情報源つき）をそのまま紹介します。'}
            </p>
            <button
              type="button"
              onClick={() => void ask()}
              disabled={pending || status === null}
              className="rpg-button mt-3 w-full bg-seto-400 disabled:opacity-60"
            >
              {pending ? 'AIが調べています…' : ai ? 'AIガイドに聞く' : 'ガイドを見る'}
            </button>
            {remainingText && <p className="mt-1 text-center text-xs text-ink-soft">{remainingText}</p>}
          </>
        ) : (
          <div className="space-y-3">
            {shown.kind === 'ai' && <p className="font-bold">{shown.guide.intro}</p>}
            <Sections sections={shown.guide.sections} />
            {shown.guide.sources.length > 0 && (
              <div>
                <h3 className="text-sm font-bold">情報源</h3>
                <ul className="list-disc pl-5 text-xs">
                  {shown.guide.sources.map((s) => (
                    <li key={s.url}>
                      <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-seto-700 underline">
                        {s.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <p className="text-xs text-ink-soft">
              {shown.kind === 'ai'
                ? `AIが登録情報だけをもとにまとめました。登録情報にないことは書きません。${shown.cached ? '（少し前の回答を使ったので、回数は減っていません）' : ''}${remainingText ? `・${remainingText}` : ''}`
                : '登録している情報をそのまま表示しています。'}
            </p>
          </div>
        )}
        {error && (
          <p role="alert" className="mt-2 text-sm font-bold text-red-700">
            {error}
          </p>
        )}
      </Card>
    </div>
  )
}
