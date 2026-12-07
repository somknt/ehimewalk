import { useCallback } from 'react'
import { Link, useSearchParams } from 'react-router'
import { api } from '../api'
import { Tabs } from '../components/Tabs'
import { Card, ErrorMessage, LoadingCards, PageTitle, Stat } from '../components/ui'
import { addDays, formatMonthDay, startOfMonth, startOfWeek, toJstDateKey, weekdayLabel } from '../domain/date'
import { activityBasisLabel } from '../domain/health'
import { useTodayActivity } from '../features/health/useTodayActivity'
import { dailyStepSeries, monthlyStepTotals, monthStartBefore } from '../domain/steps'
import type { DailySteps, DateKey, StepRecord } from '../domain/types'
import { IMPORT_PAGE_PATH, isIosDevice } from '../features/iphoneSteps/shortcut'
import { StepBarChart, type StepBar } from '../features/steps/StepBarChart'
import { useAsyncData } from '../hooks/useAsyncData'
import { useSession } from '../session/sessionContext'

/** 月別で見せる月の数（今月を含む） */
const MONTHS = 6

const TABS = [
  { id: 'week', label: '7日間' },
  { id: 'month', label: '30日間' },
  { id: 'monthly', label: '月別' },
] as const
type TabId = (typeof TABS)[number]['id']
const toTab = (value: string | null): TabId => (value === 'month' || value === 'monthly' ? value : 'week')

const fmt = (n: number) => n.toLocaleString('ja-JP')
const thousands = (n: number) => (n / 1000).toFixed(1)
const tenThousands = (n: number) => (n / 10000).toFixed(1)

function dailyBars(days: DailySteps[], today: DateKey, goal: number, weekly: boolean): StepBar[] {
  return days.map((day) => ({
    key: day.date,
    label: day.date === today ? '今日' : weekly ? weekdayLabel(day.date) : formatMonthDay(day.date),
    sublabel: weekly ? formatMonthDay(day.date) : undefined,
    value: day.steps,
    current: day.date === today,
    reached: goal > 0 && day.steps >= goal,
    srLabel: `${formatMonthDay(day.date)}（${weekdayLabel(day.date)}）`,
  }))
}

/** 期間のまとめ（合計・1 日平均・いちばん歩いた日） */
function RangeSummary({ days }: { days: DailySteps[] }) {
  const total = days.reduce((sum, d) => sum + d.steps, 0)
  const best = days.reduce<DailySteps | null>((top, d) => (d.steps > (top?.steps ?? 0) ? d : top), null)
  const items = [
    ['合計', `${fmt(total)} 歩`],
    ['1日の平均', `${fmt(Math.round(total / Math.max(1, days.length)))} 歩`],
    ['いちばん歩いた日', best ? `${formatMonthDay(best.date)}（${fmt(best.steps)} 歩）` : 'まだ記録なし'],
  ]
  return (
    <dl className="mt-4 space-y-1.5">
      {items.map(([label, value]) => (
        <div key={label} className="flex items-center justify-between gap-2 rounded-lg bg-cream px-3 py-2">
          <dt className="text-sm text-ink-soft">{label}</dt>
          <dd className="font-bold">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** 歩数のグラフ（ホームのみかんの「グラフ」から開く） */
export function StepsPage() {
  const { session } = useSession()
  const goal = session.profile.dailyGoal
  const [params, setParams] = useSearchParams()
  const tab = toTab(params.get('view'))
  const loader = useCallback(async () => {
    const today = toJstDateKey()
    const records: StepRecord[] = await api.getStepRecords(monthStartBefore(today, MONTHS - 1), today)
    return { today, records }
  }, [])
  const { state, reload } = useAsyncData(loader)

  return (
    <div className="space-y-4">
      <Link to="/" className="inline-block font-bold text-seto-700 underline">
        ← ホームへもどる
      </Link>
      <PageTitle lead="毎日の歩数と、月ごとの合計をふり返れます。">歩数のグラフ</PageTitle>
      {isIosDevice() && (
        <Link to={IMPORT_PAGE_PATH} className="block rounded-xl border-[3px] border-ink bg-white px-3 py-2 font-bold shadow-[0_3px_0_0_var(--color-ink)]">
          iPhoneの歩数を取り込む →
          <span className="block text-xs font-normal text-ink-soft">アプリを閉じていた間の歩数も、ヘルスケアから取り込めます</span>
        </Link>
      )}

      {state.status === 'loading' && <LoadingCards count={2} />}
      {state.status === 'error' && <ErrorMessage message={state.message} onRetry={reload} />}
      {state.status === 'ready' && <StepsContent today={state.data.today} records={state.data.records} goal={goal} tab={tab} onTab={(id) => setParams(id === 'week' ? {} : { view: id }, { replace: true })} />}
      <p className="text-xs text-ink-soft">体調に合わせて、無理のない範囲で歩きましょう。</p>
    </div>
  )
}

function StepsContent({
  today,
  records,
  goal,
  tab,
  onTab,
}: {
  today: DateKey
  records: StepRecord[]
  goal: number
  tab: TabId
  onTab: (id: TabId) => void
}) {
  const todaySteps = records.find((r) => r.date === today)?.steps ?? 0
  const todayActivity = useTodayActivity(todaySteps)
  const week = dailyStepSeries(records, addDays(today, -6), today)
  const month = dailyStepSeries(records, addDays(today, -29), today)
  const monthly = monthlyStepTotals(records, today, MONTHS)
  const thisWeek = dailyStepSeries(records, startOfWeek(today), today).reduce((s, d) => s + d.steps, 0)
  const thisMonth = dailyStepSeries(records, startOfMonth(today), today).reduce((s, d) => s + d.steps, 0)
  const monthNumber = Number(today.slice(5, 7))

  return (
    <>
      <Card>
        <div className="grid grid-cols-2 gap-2">
          <Stat label="今日" value={fmt(todaySteps)} unit="歩" note={`目標 ${fmt(goal)} 歩`} />
          <Stat label="今週の合計" value={fmt(thisWeek)} unit="歩" note="月曜〜今日" />
          <Stat label={`${monthNumber}月の合計`} value={fmt(thisMonth)} unit="歩" note={`${monthNumber}/1〜今日`} />
          <Stat
            label="今日の移動距離"
            value={todayActivity.distanceKm.toFixed(1)}
            unit="km"
            note={`${fmt(Math.round(todayActivity.minutes))} 分・約 ${fmt(Math.round(todayActivity.kcal))} kcal`}
          />
        </div>
        <p className="mt-2 text-xs text-ink-soft">
          距離・時間・カロリーは目安です（{activityBasisLabel(todayActivity)}
          {todayActivity.speedKmh !== null
            ? `。時間はセンサーで${Math.max(1, Math.round(todayActivity.measuredMinutes))}分ほど計測、測れない分は時速4kmで計算`
            : '。時間は時速4kmで計算'}
          ）。医療的な判断には使わないでください。
        </p>
      </Card>

      <Card tour="step-graph">
        <Tabs label="グラフの期間" tabs={TABS} active={tab} onChange={onTab}>
          {tab === 'week' && (
            <>
              <StepBarChart title="過去7日間の歩数" unitNote="単位：千歩" bars={dailyBars(week, today, goal, true)} goal={goal} formatValue={thousands} />
              <RangeSummary days={week} />
            </>
          )}
          {tab === 'month' && (
            <>
              <StepBarChart
                title="過去30日間の歩数"
                unitNote="単位：千歩"
                bars={dailyBars(month, today, goal, false)}
                goal={goal}
                formatValue={thousands}
                showValues={false}
                labelEvery={7}
              />
              <RangeSummary days={month} />
            </>
          )}
          {tab === 'monthly' && (
            <>
              <StepBarChart
                title={`月ごとの歩数（直近${MONTHS}か月）`}
                unitNote="単位：万歩。今月は今日まで"
                bars={monthly.map((m, index) => ({
                  key: m.month,
                  label: `${Number(m.month.slice(5, 7))}月`,
                  // 年は最初の月と 1 月だけ
                  sublabel: index === 0 || m.month.endsWith('-01') ? `${m.month.slice(0, 4)}年` : undefined,
                  value: m.steps,
                  current: m.month === today.slice(0, 7),
                  srLabel: `${m.month.slice(0, 4)}年${Number(m.month.slice(5, 7))}月`,
                }))}
                formatValue={tenThousands}
              />
              <ul className="mt-4 space-y-1.5">
                {[...monthly].reverse().map((m) => (
                  <li key={m.month} className="flex items-center justify-between rounded-lg bg-cream px-3 py-2">
                    <span className="font-bold">
                      {m.month.slice(0, 4)}年{Number(m.month.slice(5, 7))}月
                    </span>
                    <span className="text-sm">
                      <span className="font-bold">{fmt(m.steps)}</span> 歩・1日平均 {fmt(Math.round(m.steps / m.days))} 歩
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Tabs>
      </Card>
    </>
  )
}
