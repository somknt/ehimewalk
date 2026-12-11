// メインクエスト：第1章〜第6章。章のクエストを全部クリアすると、次の章が開く（各章の最後は、ゴールの大スポットを訪れる）。
// 報酬はコイン（1 回だけ）。判定と付与はサーバー側で行う
import { Link } from 'react-router'
import { api, type MainQuestBoard, type MainQuestStatus } from '../../api'
import { CoinIcon } from '../../components/CoinBadge'
import { Badge, Card, ErrorMessage, LoadingCards, ProgressBar } from '../../components/ui'
import { getSpot } from '../../data/spots'
import { getMainChapter, mainQuestTitle, mainQuestUnit } from '../../domain/mainQuests'
import { useAction } from '../../hooks/useAction'
import { useAsyncData } from '../../hooks/useAsyncData'
import { playSound } from '../sound/sound'

const loadBoard = () => api.getMainQuests()
const BACK = { to: '/adventure/quests?view=main', label: 'メインクエストへもどる' }

function QuestRow({ status, onClaim, claiming }: { status: MainQuestStatus; onClaim: () => void; claiming: boolean }) {
  const { quest } = status
  const spot = quest.spotId ? getSpot(quest.spotId) : undefined
  const title = mainQuestTitle(quest, spot?.name)
  const gate = quest.kind === 'visit_spot'
  const ready = status.completed && !status.claimed
  return (
    <li
      className={`rounded-xl border-[3px] p-3 ${ready ? 'border-mikan-600 bg-mikan-50' : status.claimed ? 'border-leaf-600/40 bg-leaf-50' : gate ? 'border-seto-600/60 bg-seto-50' : 'border-ink/15 bg-white'}`}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 font-bold">
          {status.claimed && <span aria-hidden="true">✓ </span>}
          {title}
        </p>
        {gate && <Badge tone="seto">章のゴール</Badge>}
      </div>
      {gate && spot ? (
        <Link to={`/adventure/spots/${spot.spotId}`} state={{ back: BACK }} className="mt-1 inline-block text-sm font-bold text-seto-700 underline">
          {spot.name}（{spot.municipality}）を見る
        </Link>
      ) : (
        <div className="mt-2">
          <div className="mb-1 flex justify-end text-sm">
            <span className="font-bold">
              {Math.min(status.progress, quest.target).toLocaleString('ja-JP')} / {quest.target.toLocaleString('ja-JP')} {mainQuestUnit(quest.kind)}
            </span>
          </div>
          <ProgressBar value={status.progress / quest.target} label={`${title}の進み具合`} />
        </div>
      )}
      <div className="mt-2 flex items-center justify-between gap-2">
        <p className="flex items-center gap-1 text-sm font-bold whitespace-nowrap">
          <CoinIcon size={18} />
          {quest.rewardCoins}コイン
        </p>
        {status.claimed ? (
          <span className="text-sm font-bold text-leaf-700">受け取り済み</span>
        ) : (
          <button
            type="button"
            onClick={onClaim}
            disabled={!ready || claiming}
            className="rpg-button min-h-11 bg-mikan-500 px-3 text-base text-white [text-shadow:1px_1px_0_var(--color-ink)] disabled:bg-gray-200 disabled:text-ink-soft disabled:[text-shadow:none]"
          >
            {ready ? '受け取る' : '未達成'}
          </button>
        )}
      </div>
    </li>
  )
}

function ChapterCard({
  board,
  chapter,
  current,
  onClaim,
  claiming,
}: {
  board: MainQuestBoard
  chapter: MainQuestBoard['chapters'][number]
  current: boolean
  onClaim: (questId: string) => void
  claiming: boolean
}) {
  const info = getMainChapter(chapter.chapter)
  const quests = board.quests.filter((s) => s.quest.chapter === chapter.chapter)
  const done = quests.filter((s) => s.claimed).length
  const ready = quests.filter((s) => s.completed && !s.claimed).length
  const previousGate = getSpot(getMainChapter(chapter.chapter - 1)?.gateSpotId ?? '')
  const heading = (
    <span className="flex flex-1 flex-wrap items-center justify-between gap-2">
      <span className="font-pixel text-lg">
        第{chapter.chapter}章 {info?.title}
      </span>
      {chapter.cleared ? (
        <Badge tone="leaf">クリア！</Badge>
      ) : !chapter.unlocked ? (
        <Badge tone="gray">🔒 まだ開いていません</Badge>
      ) : (
        <Badge tone="mikan">{ready > 0 ? `受け取れる報酬 ${ready}` : `${done} / ${quests.length}`}</Badge>
      )}
    </span>
  )

  if (!chapter.unlocked) {
    return (
      <Card className="bg-gray-50 opacity-80">
        <div className="flex">{heading}</div>
        <p className="mt-1 text-sm text-ink-soft">
          第{chapter.chapter - 1}章のクエストを全部クリアすると開きます
          {previousGate ? `（第${chapter.chapter - 1}章のゴールは「${previousGate.name}」）` : ''}。クエストは {quests.length} こ。
        </p>
      </Card>
    )
  }
  return (
    <Card tour={current ? 'main-current-chapter' : undefined}>
      <details open={current || ready > 0}>
        <summary className="flex cursor-pointer list-none items-center gap-2">
          <span aria-hidden="true" className="text-sm">
            ▶
          </span>
          {heading}
        </summary>
        <ul className="mt-3 space-y-2">
          {quests.map((status) => (
            <QuestRow
              key={status.quest.questId}
              status={status}
              onClaim={() => onClaim(status.quest.questId)}
              claiming={claiming}
            />
          ))}
        </ul>
      </details>
    </Card>
  )
}

export function MainQuests() {
  const { state, reload, update } = useAsyncData(loadBoard)
  const claim = useAction(async (questId: string) => {
    const result = await api.claimMainQuest(questId)
    update(() => result.board)
    // 章のゴールで次の章が開いたら、ファンファーレ
    const opened = result.board.chapters.filter((c) => c.unlocked).length > (state.status === 'ready' ? state.data.chapters.filter((c) => c.unlocked).length : 0)
    playSound(opened ? 'fanfare' : 'success')
  })

  if (state.status === 'loading') return <LoadingCards count={3} />
  if (state.status === 'error') return <ErrorMessage message={state.message} onRetry={reload} />

  const board = state.data
  // いま進めている章（開いていて、まだクリアしていない最初の章）
  const current = board.chapters.find((c) => c.unlocked && !c.cleared)?.chapter
  return (
    <div className="space-y-3" data-tour="main-quests">
      <p className="text-sm text-ink-soft">
        第1章から第6章まで。章のクエストを全部クリアすると、次の章が開きます。各章の最後は、ゴールの大スポット（みかん3個）をおとずれること。報酬はコインで、1 回だけ受け取れます。
      </p>
      {claim.error && (
        <p role="alert" className="text-sm font-bold text-red-700">
          {claim.error}
        </p>
      )}
      {board.chapters.every((c) => c.cleared) && (
        <p role="status" className="rounded-xl bg-mikan-100 px-3 py-2 font-bold text-mikan-800">
          メインクエストを全部クリアしました！ 愛媛の冒険、おつかれさまでした。
        </p>
      )}
      {board.chapters.map((chapter) => (
        <ChapterCard
          key={chapter.chapter}
          board={board}
          chapter={chapter}
          current={chapter.chapter === current}
          onClaim={(questId) => void claim.run(questId)}
          claiming={claim.pending}
        />
      ))}
    </div>
  )
}
