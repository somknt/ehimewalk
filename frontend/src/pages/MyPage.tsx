import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router'
import { api, type ActivitySummary } from '../api'
import { TextField, Toggle } from '../components/forms'
import { NAV_ICONS, type NavIconName } from '../components/icons'
import { PixelArt } from '../components/PixelArt'
import { Tabs } from '../components/Tabs'
import { Badge, Card, CardTitle, ErrorMessage, LoadingCards, PageTitle } from '../components/ui'
import { getSpot, SPOTS } from '../data/spots'
import { addDays, formatMonthDay, toJstDateKey, weekdayLabel } from '../domain/date'
import { BODY_LIMITS, STRIDE_PER_HEIGHT, strideFor, weightFor } from '../domain/health'
import { MAX_DAILY_GOAL, MIN_DAILY_GOAL, summarizeSteps } from '../domain/steps'
import { DemoModeToggle } from '../features/admin/DemoModeToggle'
import { clearTestMode, demoPanelPath, isTesterOnly, setTestMode } from '../features/admin/testMode'
import { bodySettings, useBodySettings } from '../features/health/bodySettings'
import { titleName } from '../domain/titles'
import type { StepRecord, Visit } from '../domain/types'
import { AppearanceFields } from '../features/character/AppearanceFields'
import { CharacterAvatar } from '../features/character/CharacterAvatar'
import { CharacterStage } from '../features/character/CharacterStage'
import { clearLocationChoice } from '../features/geo/locationChoice'
import { LocationSettingsCard } from '../features/permissions/LocationSettingsCard'
import { resetFirstPermissionPrompt } from '../features/permissions/firstPromptStore'
import { SETTINGS_PATH } from '../features/settings/settingsPath'
import { aiGuideHistory } from '../features/spots/aiGuideHistory'
import { StepCounterCard } from '../features/pedometer/StepCounterCard'
import { pedometer } from '../features/pedometer/pedometer'
import { aiQuestHistory } from '../features/quests/aiQuestHistory'
import { clearAiSuggestions } from '../features/quests/aiSuggestions'
import { tourStore } from '../features/tour/tourStore'
import { SoundSettingsCard } from '../features/sound/SoundControls'
import { useAction } from '../hooks/useAction'
import { useAsyncData } from '../hooks/useAsyncData'
import { useSession } from '../session/sessionContext'

/** マイページの 4 つのページ。1 枚目にキャラクター、目標・称号・記録は次のページ */
const MYPAGE_TABS = [
  // 幅 360px のスマホでも 1 行に収まるよう「キャラ」
  { id: 'character', label: 'キャラ' },
  // 歩数の目標と、からだの情報（歩幅・体重。歩いた距離やカロリーの計算に使う）
  { id: 'goal', label: '目標' },
  { id: 'titles', label: '称号' },
  { id: 'records', label: '記録' },
] as const
type MyPageTab = (typeof MYPAGE_TABS)[number]['id']
const toMyPageTab = (value: string | null): MyPageTab =>
  MYPAGE_TABS.find((t) => t.id === value)?.id ?? 'character'

const GOAL_PRESETS = [4000, 6000, 8000, 10000]
const SOURCE_LABELS: Record<StepRecord['source'], string> = {
  device_motion: 'センサー',
  demo: 'テスト',
  healthkit: 'ヘルスケア',
  health_connect: 'ヘルスコネクト',
}

function ErrorText({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <p role="alert" className="mt-2 text-sm font-bold text-red-700">
      {message}
    </p>
  )
}

function SavedText({ show }: { show: boolean }) {
  return show ? (
    <p role="status" className="mt-2 text-sm font-bold text-leaf-700">
      保存しました
    </p>
  ) : null
}

function ProfileCard() {
  const { session, setSession, applyCharacter } = useSession()
  const { profile, character } = session
  const [characterName, setCharacterName] = useState(character.name)
  const [username, setUsername] = useState(profile.username)
  const [appearance, setAppearance] = useState(character.appearance)
  const [saved, setSaved] = useState(false)

  const save = useAction(async () => {
    setSaved(false)
    const wasAdmin = api.admin !== null
    const wasTester = isTesterOnly()
    // 先にユーザー名（名前も一緒に送り、管理者・テスト用のアカウントになるかをサーバーが決める）。
    // 名前「admin」は管理者にしか保存できないため、名前はそのあとで保存する
    const next = await api.updateProfile({ username, characterName })
    applyCharacter(await api.updateCharacter({ name: characterName, appearance }))
    setSession(next)
    if (!wasAdmin && api.admin) {
      // 管理者になった：管理者ツールを開き直す（各画面のメニューを新しくする）
      window.location.assign(`${import.meta.env.BASE_URL}admin`)
      return
    }
    if (!wasAdmin && !wasTester && isTesterOnly()) {
      // テスト用のアカウントになった：テスト用の操作を画面に出して、テスト用ツールを開く
      setTestMode(true)
      window.location.assign(`${import.meta.env.BASE_URL}admin`)
      return
    }
    if (wasTester && api.demo === null) {
      // 名前かユーザー名がデモでなくなった：ふつうのアカウントに戻ったので、デモモードと操作ガイドをやめて読み直す
      clearTestMode()
      tourStore.stop()
      window.location.assign(`${import.meta.env.BASE_URL}mypage`)
      return
    }
    setUsername(next.profile.username)
    setSaved(true)
  })
  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    void save.run()
  }

  return (
    <Card>
      <CardTitle>プロフィール</CardTitle>
      <div className="flex items-center gap-4">
        <CharacterAvatar
          character={{ ...character, name: characterName, appearance }}
          scale={5}
          showPet={false}
          className="h-28 w-24 shrink-0 rounded-xl border-[3px] border-ink"
        />
        <div>
          <p className="font-pixel text-2xl">{character.name}</p>
          <p className="mt-1 inline-block rounded-lg border-2 border-ink bg-mikan-100 px-2 py-0.5 text-sm font-bold">
            {titleName(profile.titleId)}
          </p>
          <p className="mt-2 text-sm text-ink-soft">
            フレンドID：<span className="font-pixel tracking-widest text-ink">{profile.friendCode}</span>
          </p>
        </div>
      </div>
      <details className="mt-4">
        <summary className="cursor-pointer py-2 font-bold text-seto-700">名前・見た目を変える</summary>
        <form onSubmit={onSubmit} className="mt-2 space-y-4">
          <TextField label="キャラクターの名前" value={characterName} onChange={setCharacterName} maxLength={12} />
          <TextField
            label="ユーザー名（ランキングに表示）"
            value={username}
            onChange={setUsername}
            maxLength={12}
            hint="本名は入れないでください。"
          />
          <AppearanceFields value={appearance} onChange={setAppearance} />
          <button type="submit" disabled={save.pending} className="rpg-button w-full bg-mikan-500 text-white disabled:opacity-60">
            保存する
          </button>
          <ErrorText message={save.error} />
          <SavedText show={saved} />
        </form>
      </details>
    </Card>
  )
}

function GoalCard() {
  const { session, setSession } = useSession()
  const [goal, setGoal] = useState(String(session.profile.dailyGoal))
  const [saved, setSaved] = useState(false)
  const save = useAction(async (value: number) => {
    setSaved(false)
    setSession(await api.updateProfile({ dailyGoal: value }))
    setGoal(String(value))
    setSaved(true)
  })
  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    void save.run(Number(goal))
  }

  return (
    <Card>
      <CardTitle>1日の歩数目標</CardTitle>
      <p className="mb-3">
        いまの目標：<span className="font-pixel text-2xl">{session.profile.dailyGoal.toLocaleString('ja-JP')}</span> 歩
      </p>
      <div className="grid grid-cols-4 gap-2">
        {GOAL_PRESETS.map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => void save.run(preset)}
            aria-pressed={session.profile.dailyGoal === preset}
            className={`min-h-12 rounded-xl border-[3px] text-sm font-bold ${
              session.profile.dailyGoal === preset ? 'border-ink bg-mikan-100' : 'border-ink/25 bg-white'
            }`}
          >
            {preset.toLocaleString('ja-JP')}
          </button>
        ))}
      </div>
      <form onSubmit={onSubmit} className="mt-3 flex items-end gap-2">
        <label className="flex-1">
          <span className="text-sm font-bold">自分で決める（{MIN_DAILY_GOAL.toLocaleString('ja-JP')}〜{MAX_DAILY_GOAL.toLocaleString('ja-JP')}歩）</span>
          <input
            type="number"
            inputMode="numeric"
            min={MIN_DAILY_GOAL}
            max={MAX_DAILY_GOAL}
            step={100}
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            className="mt-1 block min-h-12 w-full rounded-xl border-[3px] border-ink bg-white px-3 text-lg"
          />
        </label>
        <button type="submit" disabled={save.pending} className="rpg-button bg-white">
          設定
        </button>
      </form>
      <ErrorText message={save.error} />
      <SavedText show={saved} />
      <p className="mt-3 text-xs text-ink-soft">
        参考：健康日本21（第三次）の目標は、20〜64歳で1日8,000歩、65歳以上で6,000歩です。無理のない目標から始めましょう。
      </p>
    </Card>
  )
}

/** からだの情報（任意）。ホームの移動距離・消費カロリーの計算に使う。この端末だけに保存する */
function BodyCard() {
  const body = useBodySettings()
  const toText = (v: number | undefined) => (v === undefined ? '' : String(v))
  const [height, setHeight] = useState(toText(body.heightCm))
  const [weight, setWeight] = useState(toText(body.weightKg))
  const [stride, setStride] = useState(toText(body.strideCm))
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const used = strideFor(body)
  const ref = useRef<HTMLDivElement>(null)
  const { hash } = useLocation()
  // ホームの「変更」から来たら、このカードまで動かす
  useEffect(() => {
    if (hash === '#body') ref.current?.scrollIntoView({ block: 'start' })
  }, [hash])

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    setSaved(false)
    const parse = (text: string, field: keyof typeof BODY_LIMITS, label: string): number | undefined | 'bad' => {
      if (text.trim() === '') return undefined
      const value = Number(text)
      const { min, max } = BODY_LIMITS[field]
      if (!Number.isFinite(value) || value < min || value > max) {
        setError(`${label}は${min}〜${max}の数で入れてください（空欄でもかまいません）。`)
        return 'bad'
      }
      return value
    }
    const heightCm = parse(height, 'heightCm', '身長')
    const weightKg = parse(weight, 'weightKg', '体重')
    const strideCm = parse(stride, 'strideCm', '歩幅')
    if (heightCm === 'bad' || weightKg === 'bad' || strideCm === 'bad') return
    setError(null)
    bodySettings.set({ heightCm, weightKg, strideCm })
    setSaved(true)
  }

  const field = (label: string, unit: string, value: string, onChange: (v: string) => void, hint?: string) => (
    <label className="block">
      <span className="text-sm font-bold">{label}</span>
      <span className="mt-1 flex items-center gap-2">
        <input
          type="number"
          inputMode="decimal"
          step="0.1"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="block min-h-12 w-full rounded-xl border-[3px] border-ink bg-white px-3 text-lg"
        />
        <span className="shrink-0 text-sm">{unit}</span>
      </span>
      {hint && <span className="mt-0.5 block text-xs text-ink-soft">{hint}</span>}
    </label>
  )

  return (
    <Card>
      <div id="body" ref={ref} className="scroll-mt-24" />
      <CardTitle>からだの情報（任意）</CardTitle>
      <p className="text-sm">ホームの移動距離と消費カロリーを、あなたに合わせて計算します。</p>
      <p className="mt-1 text-sm">
        いまの計算：歩幅 <span className="font-bold">{Math.round(used.strideM * 100)}cm</span>
        {used.basis === 'height' ? '（身長から）' : used.basis === 'measured' ? '（入力した歩幅）' : '（標準）'}・体重{' '}
        <span className="font-bold">{weightFor(body)}kg</span>
        {body.weightKg === undefined && '（標準）'}
      </p>
      <form onSubmit={onSubmit} className="mt-3 space-y-3">
        <div className="grid grid-cols-2 gap-3">
          {field('身長', 'cm', height, setHeight)}
          {field('体重', 'kg', weight, setWeight)}
        </div>
        {field('歩幅（わかれば）', 'cm', stride, setStride, `空欄なら身長 × ${STRIDE_PER_HEIGHT} を歩幅の目安にします。10歩あるいた距離を10で割ると、自分の歩幅がわかります。`)}
        <button type="submit" className="rpg-button w-full bg-white">
          保存する
        </button>
        <ErrorText message={error} />
        <SavedText show={saved} />
      </form>
      <p className="mt-3 text-xs text-ink-soft">
        この端末だけに保存し、サーバーには送りません。歩いた時間は、この端末のセンサーで歩数を数えている間だけ測れます（測れない分は時速4kmで計算）。カロリーは歩く速さに合わせたMETs（国立健康・栄養研究所「身体活動のメッツ表」）から出す目安です。
      </p>
    </Card>
  )
}

function SettingsCard() {
  const { session, setSession } = useSession()
  const update = useAction(async (patch: Parameters<typeof api.updateProfile>[0]) => setSession(await api.updateProfile(patch)))
  return (
    <Card>
      <CardTitle>設定</CardTitle>
      <div className="divide-y divide-ink/10">
        <Toggle
          label="愛媛県ランキングに参加する"
          description="参加すると、愛媛県ランキングにユーザー名と週間歩数が表示されます。"
          checked={session.profile.ehimeRankingOptIn}
          disabled={update.pending}
          onChange={(checked) => void update.run({ ehimeRankingOptIn: checked })}
        />
        <Toggle
          label="ガチャの演出を短くする"
          description="アニメーションを省いて、すぐに結果を表示します。"
          checked={session.profile.reduceGachaEffects}
          disabled={update.pending}
          onChange={(checked) => void update.run({ reduceGachaEffects: checked })}
        />
      </div>
      <ErrorText message={update.error} />
    </Card>
  )
}

function TitlesCard() {
  const { session, setSession } = useSession()
  const select = useAction(async (titleId: string) => setSession(await api.updateProfile({ titleId })))
  const unlocked = session.titles.filter((t) => t.unlocked).length
  return (
    <Card>
      <CardTitle aside={<span className="font-pixel">{unlocked} / {session.titles.length}</span>}>称号</CardTitle>
      <ul className="space-y-2">
        {session.titles.map((title) => {
          const selected = session.profile.titleId === title.titleId
          return (
            <li key={title.titleId}>
              <button
                type="button"
                disabled={!title.unlocked || select.pending}
                aria-pressed={selected}
                onClick={() => void select.run(title.titleId)}
                className={`flex min-h-12 w-full items-center justify-between gap-2 rounded-xl border-[3px] px-3 py-2 text-left ${
                  selected ? 'border-ink bg-mikan-100' : title.unlocked ? 'border-ink/25 bg-white' : 'border-dashed border-ink/20 bg-cream text-ink-soft'
                }`}
              >
                <span>
                  <span className="block font-bold">{title.unlocked ? title.name : '？？？'}</span>
                  <span className="block text-xs">{title.condition}</span>
                </span>
                {selected ? <Badge tone="mikan">表示中</Badge> : title.unlocked ? <span className="text-sm">これにする</span> : null}
              </button>
            </li>
          )
        })}
      </ul>
      <ErrorText message={select.error} />
    </Card>
  )
}

function StepHistoryCard({ records, goal }: { records: StepRecord[]; goal: number }) {
  const sorted = [...records].sort((a, b) => b.date.localeCompare(a.date))
  return (
    <Card>
      <CardTitle>歩数履歴（30日）</CardTitle>
      {sorted.length === 0 ? (
        <p className="text-ink-soft">まだ記録がありません。</p>
      ) : (
        <div className="max-h-96 overflow-y-auto">
          <table className="w-full text-left">
            <thead className="sticky top-0 bg-white">
              <tr className="border-b-2 border-ink text-sm">
                <th scope="col" className="py-1.5">日付</th>
                <th scope="col" className="py-1.5 text-right">歩数</th>
                <th scope="col" className="py-1.5 text-right">取得元</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((record) => (
                <tr key={record.date} className="border-b border-ink/10">
                  <td className="py-1.5">
                    {formatMonthDay(record.date)}（{weekdayLabel(record.date)}）
                  </td>
                  <td className="py-1.5 text-right font-bold">
                    {record.steps.toLocaleString('ja-JP')}
                    {record.steps >= goal && <span className="ml-1 text-leaf-700" aria-label="目標達成">★</span>}
                  </td>
                  <td className="py-1.5 text-right text-sm text-ink-soft">{SOURCE_LABELS[record.source]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-2 text-xs text-ink-soft">★は目標を達成した日です。</p>
    </Card>
  )
}

const formatDate = (iso: string) =>
  new Intl.DateTimeFormat('ja-JP', { timeZone: 'Asia/Tokyo', month: 'numeric', day: 'numeric' }).format(new Date(iso))

function VisitHistoryCard({ visits }: { visits: Visit[] }) {
  const sorted = [...visits].sort((a, b) => b.visitedAt.localeCompare(a.visitedAt))
  return (
    <Card>
      <CardTitle>訪問履歴</CardTitle>
      {sorted.length === 0 ? (
        <p className="text-ink-soft">まだ訪れたスポットはありません。冒険画面からチェックインしてみよう！</p>
      ) : (
        <ul className="space-y-2">
          {sorted.map((visit) => (
            <li key={visit.spotId} className="flex items-center justify-between gap-2 rounded-lg bg-cream px-3 py-2">
              <span className="font-bold">{getSpot(visit.spotId)?.name}</span>
              <span className="text-sm text-ink-soft">
                {formatDate(visit.visitedAt)}・{visit.via === 'ai_quest' ? 'AIクエスト経由' : '一覧から'}
                {!visit.verified && '・テスト'}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

function ActivityCard({ activity }: { activity: ActivitySummary }) {
  const items = [
    ['利用日数', `${activity.activeDays}日`],
    ['目標を達成した日', `${activity.goalAchievedDays} / ${activity.recordedDays}日`],
    ['AIクエストを作った回数', `${activity.questGenerations}回`],
    ['AIクエスト経由の訪問', `${activity.visitsViaQuest}か所`],
    ['一覧からの訪問', `${activity.visitsViaList}か所`],
    ['ガチャを引いた回数', `${activity.gachaDraws}回`],
  ]
  return (
    <Card>
      <CardTitle>あなたの記録</CardTitle>
      <dl className="grid grid-cols-2 gap-2">
        {items.map(([label, value]) => (
          <div key={label} className="rounded-xl bg-cream p-3">
            <dt className="text-sm text-ink-soft">{label}</dt>
            <dd className="font-pixel text-xl">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-xs text-ink-soft">{api.mode === 'mock' ? 'この端末に保存された記録です。' : 'あなたのアカウントの記録です。'}</p>
    </Card>
  )
}

function DangerZone() {
  const remove = useAction(async () => {
    await api.deleteAllData()
    pedometer.resetForNewUser()
    // からだの情報（身長・体重・歩幅）も消す
    bodySettings.clear()
    // AI が提案したコース・AI 観光ガイド（最近・お気に入り）も消す
    aiQuestHistory.clear()
    aiGuideHistory.clear()
    // AI の今週のミッション・おすすめの保存も消す（AI の回数はサーバーで 5 / 5 に戻る）
    clearAiSuggestions()
    // 現在地を使うかの選択と、はじめての確認も、最初の状態に戻す
    clearLocationChoice()
    resetFirstPermissionPrompt()
    // デモモードと操作ガイドもやめる（サーバーでも、管理者・テスト用のアカウントをやめている）
    clearTestMode()
    tourStore.stop()
    // 保存データを消したので、最初の画面から読み込み直す
    window.location.assign(import.meta.env.BASE_URL)
  })
  const onClick = () => {
    if (
      window.confirm(
        'キャラクター、コイン、アイテム、歩数の記録、AIが提案したコース（お気に入りを含む）をすべて削除して、最初の状態に戻します。AIの今日の回数も戻り、デモモードも終わります。元に戻せません。削除しますか？',
      )
    ) {
      void remove.run()
    }
  }
  return (
    <Card className="border-red-700">
      <CardTitle>アカウント</CardTitle>
      {api.mode === 'mock' && (
        <p className="text-sm">ログインと、実際の利用者どうしのフレンドは、AWS連携（フェーズ2）で追加します。</p>
      )}
      <button type="button" onClick={onClick} disabled={remove.pending} className="rpg-button mt-3 w-full bg-red-50 text-red-800">
        すべてのデータを削除する
      </button>
      <ErrorText message={remove.error} />
    </Card>
  )
}

interface MyPageData {
  records: StepRecord[]
  visits: Visit[]
  activity: ActivitySummary
}

export function MyPage() {
  const { session, setSession } = useSession()
  // どのページ（タブ）を出すか。URL に残して、ほかの画面から戻ってきても同じページにする
  const [params, setParams] = useSearchParams()
  const tab = toMyPageTab(params.get('tab'))
  const loader = useCallback(async (): Promise<MyPageData> => {
    const today = toJstDateKey()
    const [fresh, records, visits, activity] = await Promise.all([
      api.getSession(),
      api.getStepRecords(addDays(today, -29), today),
      api.getVisits(),
      api.getActivitySummary(),
    ])
    // 称号の獲得状況など、ほかの画面での変化を反映する
    setSession(fresh)
    return { records, visits, activity }
  }, [setSession])
  const { state, reload } = useAsyncData(loader)
  const visitedCount = state.status === 'ready' ? SPOTS.filter((s) => state.data.visits.some((v) => v.spotId === s.spotId)).length : null

  return (
    <div className="space-y-4">
      {/* 見出しの行：図鑑・設定（設定はアプリに 1 つ。ここが唯一の入り口）・管理者 */}
      <div className="flex items-center justify-between gap-2">
        <PageTitle>マイページ</PageTitle>
        <nav aria-label="マイページのメニュー" className="flex shrink-0 items-center gap-1.5">
          <HeaderButton
            to="/mypage/zukan"
            icon="zukan"
            label="図鑑"
            detail={visitedCount === null ? undefined : `${visitedCount}/${SPOTS.length}`}
            tour="mypage-menu-zukan"
          />
          {/* 管理者のアカウントだけ。テスト用のアカウントには、テスト用の操作だけ */}
          {(api.admin || api.demo) && <HeaderButton to="/admin" icon="globe" label={api.admin ? '管理' : 'デモ'} />}
          <HeaderButton to={SETTINGS_PATH} icon="settings" label="設定" tour="mypage-settings" />
        </nav>
      </div>

      {/* 縦に長くしないよう、4 つのページ（タブ。左右のスワイプでも切り替え）に分ける */}
      <Tabs
        label="マイページの切り替え"
        tabs={MYPAGE_TABS}
        active={tab}
        onChange={(id) => setParams(id === 'character' ? {} : { tab: id }, { replace: true })}
        tour="mypage-tab"
        swipeable
      >
        {tab === 'character' && (
          <div className="grid gap-4 md:grid-cols-2 md:items-start">
            {/* キャラクター（以前はホームにあった）。ひとことは今日の歩数から決める */}
            <div className="space-y-4">
              <CharacterStage
                character={session.character}
                profile={session.profile}
                steps={summarizeSteps(state.status === 'ready' ? state.data.records : [], toJstDateKey(), session.profile.dailyGoal)}
              />
              <Link to="/gacha/wardrobe" className="rpg-button w-full bg-seto-300">
                着せ替えする
              </Link>
            </div>
            <ProfileCard />
          </div>
        )}
        {tab === 'goal' && (
          <div className="grid gap-4 md:grid-cols-2 md:items-start">
            <GoalCard />
            <BodyCard />
          </div>
        )}
        {tab === 'titles' && <TitlesCard />}
        {tab === 'records' && (
          <div className="space-y-4">
            {state.status === 'loading' && <LoadingCards count={2} />}
            {state.status === 'error' && <ErrorMessage message={state.message} onRetry={reload} />}
            {state.status === 'ready' && (
              <>
                <ActivityCard activity={state.data.activity} />
                <div className="grid gap-4 md:grid-cols-2 md:items-start">
                  <StepHistoryCard records={state.data.records} goal={session.profile.dailyGoal} />
                  <VisitHistoryCard visits={state.data.visits} />
                </div>
              </>
            )}
          </div>
        )}
      </Tabs>

      {/* 管理者とテスト用のアカウントだけ：デモモードの切り替え（ページの切り替えより下に置き、ふだんの表示を押し下げない） */}
      {api.demo && <DemoModeCard />}
    </div>
  )
}

/** デモモード（管理者とテスト用のアカウントだけ）。オンにすると、各画面にテスト用の操作が出る */
function DemoModeCard() {
  return (
    <Card className="border-dashed bg-seto-50">
      <CardTitle aside={<Badge tone="seto">{api.admin ? '管理者' : 'テスト用'}</Badge>}>デモモード</CardTitle>
      <DemoModeToggle />
      <Link to={demoPanelPath()} className="rpg-button mt-2 w-full bg-white">
        コイン・歩数を足す・発表用のデータ
      </Link>
    </Card>
  )
}

/** マイページの見出しの横の小さなボタン（アイコンと名前。図鑑は訪れた数も） */
function HeaderButton({ to, icon, label, detail, tour }: { to: string; icon: NavIconName; label: string; detail?: string; tour?: string }) {
  return (
    <Link
      to={to}
      data-tour={tour}
      aria-label={detail ? `${label}（${detail} か所）` : label}
      className="flex min-h-12 min-w-12 flex-col items-center justify-center rounded-xl border-[3px] border-ink bg-white px-1.5 leading-tight shadow-[0_3px_0_0_var(--color-ink)] active:translate-y-0.5 active:shadow-none"
    >
      <PixelArt width={8} height={8} layers={[NAV_ICONS[icon]]} className="text-mikan-700" style={{ width: 20, height: 20 }} />
      <span className="text-[0.65rem] font-bold whitespace-nowrap">{detail ? `${label} ${detail}` : label}</span>
    </Link>
  )
}

/** 設定の画面の 3 つのページ（タブ。スワイプでも切り替え） */
const SETTINGS_TABS = [
  { id: 'device', label: '歩数・位置' },
  { id: 'app', label: 'アプリ' },
  { id: 'data', label: 'データ' },
] as const
type SettingsTab = (typeof SETTINGS_TABS)[number]['id']
const toSettingsTab = (value: string | null): SettingsTab => SETTINGS_TABS.find((t) => t.id === value)?.id ?? 'device'

/**
 * 設定（アプリに 1 つだけ。ホームの「設定」・マイページの歯車から開く。SETTINGS_PATH）。
 * 戻る先は、開いた画面（state.back）。無ければマイページ
 */
export function MySettingsPage() {
  const location = useLocation()
  const [params, setParams] = useSearchParams()
  const tab = toSettingsTab(params.get('tab'))
  const backState = (location.state as { back?: { to?: unknown; label?: unknown } } | null)?.back
  const back =
    typeof backState?.to === 'string' && backState.to.startsWith('/') && typeof backState.label === 'string'
      ? { to: backState.to, label: backState.label }
      : { to: '/mypage', label: 'マイページへもどる' }
  return (
    <div className="space-y-4">
      <Link to={back.to} className="inline-block font-bold text-seto-700 underline">
        ← {back.label}
      </Link>
      <div className="flex items-center gap-3">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-white">
          <PixelArt width={8} height={8} layers={[NAV_ICONS.settings]} style={{ width: 30, height: 30 }} />
        </span>
        <PageTitle>設定</PageTitle>
      </div>
      <Tabs
        label="設定の切り替え"
        tabs={SETTINGS_TABS}
        active={tab}
        onChange={(id) => setParams(id === 'device' ? {} : { tab: id }, { replace: true, state: location.state })}
        tour="settings-tab"
        swipeable
      >
        {tab === 'device' && (
          <div className="grid gap-4 md:grid-cols-2 md:items-start">
            {/* 歩数の計測（はじめる・止める。センサーの許可） */}
            <StepCounterCard />
            <LocationSettingsCard />
          </div>
        )}
        {tab === 'app' && (
          <div className="grid gap-4 md:grid-cols-2 md:items-start">
            <SoundSettingsCard />
            <SettingsCard />
          </div>
        )}
        {tab === 'data' && <DangerZone />}
      </Tabs>
    </div>
  )
}
