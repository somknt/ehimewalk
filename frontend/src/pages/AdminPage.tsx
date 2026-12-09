import { useCallback, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { api, type AdminApi, type AdminDashboard, type AdminUserLookup } from '../api'
import { Tabs } from '../components/Tabs'
import { TierMikans } from '../components/TierMikans'
import { ActionError, Badge, Card, CardTitle, ErrorMessage, LoadingCards, PageTitle, Stat } from '../components/ui'
import { formatMonthDay, weekdayLabel } from '../domain/date'
import { DemoModeToggle } from '../features/admin/DemoModeToggle'
import { DemoToolsCard } from '../features/demo/DemoToolsCard'
import { ShowcaseCard } from '../features/demo/ShowcaseCard'
import { TourReplayCard } from '../features/tour/TourReplayCard'
import { useAction } from '../hooks/useAction'
import { useAsyncData } from '../hooks/useAsyncData'
import { useSession } from '../session/sessionContext'

const num = (n: number) => n.toLocaleString('ja-JP')

const SOURCE_LABELS: Record<string, string> = {
  device_motion: 'センサー',
  healthkit: 'ヘルスケア（iPhone）',
  health_connect: 'ヘルスコネクト（Android）',
  demo: 'テスト',
}

const VERIFICATION_LABELS: Record<string, string> = {
  trusted: '確認済み',
  pending: '確認待ち',
  excluded: '集計に入れない',
}

/** ABCD2345 → ABCD-2345（見やすく） */
const formatFriendCode = (code: string) => (/^[A-Z0-9]{8}$/.test(code) ? `${code.slice(0, 4)}-${code.slice(4)}` : code)

const formatDateTime = (iso: string) =>
  new Intl.DateTimeFormat('ja-JP', { timeZone: 'Asia/Tokyo', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(
    new Date(iso),
  )

/**
 * 管理者ツール（管理者のアカウントだけ。サーバーも管理者かを確かめる）。
 * テスト用のアカウント（名前とユーザー名が demo / デモ）には、テスト用の操作だけを出す（テスト用ツール）
 */
export function AdminPage() {
  const admin = api.admin
  const tester = !admin && api.demo !== null
  return (
    <div className="max-w-3xl space-y-4">
      <Link to="/mypage" className="inline-block font-bold text-seto-700 underline">
        ← マイページへもどる
      </Link>
      {tester ? (
        <>
          <PageTitle lead="デモモードの操作です。効くのは自分のアカウントだけです。">デモモード</PageTitle>
          <TestToolsContent />
        </>
      ) : (
        <>
          <PageTitle lead="利用のようすの集計、利用者の確認、テスト用の操作">管理者ツール</PageTitle>
          {admin ? <AdminContent admin={admin} /> : <NotAdminCard />}
        </>
      )}
    </div>
  )
}

/** テスト用の操作（管理者のタブ「テスト」と、テスト用のアカウントの画面） */
function TestToolsContent({ admin }: { admin?: AdminApi }) {
  return (
    <div className="space-y-4">
      <TestModeCard admin={admin} />
      <DemoToolsCard />
      <ShowcaseCard />
      <TourReplayCard />
      {admin && <AdminRulesCard />}
    </div>
  )
}

/** 管理者でないとき。アカウントは端末（ブラウザ）ごとなので、この端末のフレンドIDを出す */
function NotAdminCard() {
  const { session } = useSession()
  const code = formatFriendCode(session.profile.friendCode)
  return (
    <Card>
      <CardTitle>管理者だけのページです</CardTitle>
      <p>このアカウントは管理者ではないため、このページは使えません。</p>
      <p className="mt-3 text-sm">
        この端末のフレンドID：<span className="font-pixel tracking-widest">{code}</span>
      </p>
      <p className="mt-1 text-xs text-ink-soft">
        アカウントは端末（ブラウザ）ごとに別です。この端末を管理者にするときは、マイページの「名前・見た目を変える」で、キャラクターの名前を「admin」、ユーザー名を合言葉にしてください。または、Supabase の SQL Editor で次を実行してから、画面を読み込み直してください。
      </p>
      <pre className="mt-1 whitespace-pre-wrap break-all rounded-lg bg-ink p-2 text-xs text-white">{`select public.admin_grant('${code}');`}</pre>
      <Link to="/" className="rpg-button mt-3 w-full bg-white">
        ホームへ
      </Link>
    </Card>
  )
}

const ADMIN_TABS = [
  { id: 'overview', label: '概要' },
  { id: 'users', label: '利用者' },
  { id: 'test', label: 'デモ' },
] as const
type AdminTab = (typeof ADMIN_TABS)[number]['id']
const toAdminTab = (value: string | null): AdminTab => (value === 'users' || value === 'test' ? value : 'overview')

/** スマホでも使いやすいよう、タブで 3 つに分ける（いまのタブは ?tab= に残す） */
function AdminContent({ admin }: { admin: AdminApi }) {
  const [params, setParams] = useSearchParams()
  const tab = toAdminTab(params.get('tab'))
  return (
    <Tabs
      label="管理者ツールの切り替え"
      tabs={ADMIN_TABS}
      active={tab}
      onChange={(id) => setParams(id === 'overview' ? {} : { tab: id }, { replace: true })}
    >
      {tab === 'overview' && (
        <div className="space-y-4">
          <DashboardSection admin={admin} />
        </div>
      )}
      {tab === 'users' && <UserLookupCard admin={admin} />}
      {tab === 'test' && <TestToolsContent admin={admin} />}
    </Tabs>
  )
}

// ---------- 概要 ----------

function DashboardSection({ admin }: { admin: AdminApi }) {
  const loader = useCallback(() => admin.getDashboard(), [admin])
  const { state, reload } = useAsyncData(loader)
  if (state.status === 'loading') return <LoadingCards count={3} />
  if (state.status === 'error') return <ErrorMessage message={state.message} onRetry={reload} />
  const d = state.data
  return (
    <>
      <Card>
        <CardTitle
          aside={
            <button type="button" onClick={reload} className="text-sm font-bold text-seto-700 underline">
              読み込み直す
            </button>
          }
        >
          概要
        </CardTitle>
        <p className="mb-3 text-xs text-ink-soft">
          {formatDateTime(d.generatedAt)} 時点。
          {api.mode === 'mock'
            ? 'お試し版なので、この端末のデータだけで集計しています。'
            : `管理者とテスト用のアカウント（${num(d.users.excluded)}人）は数えていません。`}
        </p>
        <div className="grid grid-cols-2 gap-2">
          <Stat label="利用者" value={num(d.users.total)} unit="人" note={`今日 +${num(d.users.newToday)}・7日 +${num(d.users.new7d)}`} />
          <Stat label="今日使った人" value={num(d.active.today)} unit="人" note={`7日 ${num(d.active.d7)}人・30日 ${num(d.active.d30)}人`} />
          <Stat label="今日の歩数（合計）" value={num(d.steps.today)} unit="歩" note={`7日 ${num(d.steps.d7)}歩`} />
          <Stat label="1人1日あたり（7日）" value={num(d.steps.avgPerUserDay7d)} unit="歩" />
          <Stat
            label="今日のチェックイン"
            value={num(d.checkIns.today)}
            unit="回"
            note={`7日 ${num(d.checkIns.d7)}回（観光地 ${num(d.checkIns.spot7d)}・小スポット ${num(d.checkIns.small7d)}）`}
          />
          <Stat label="現地で確かめたチェックイン（7日）" value={num(d.checkIns.verified7d)} unit="回" />
          <Stat label="AIクエスト（7日）" value={num(d.aiQuests7d)} unit="回" />
          <Stat label="ガチャ（7日）" value={num(d.gachaDraws7d)} unit="回" />
          <Stat label="iPhoneの歩数の取り込み（7日）" value={num(d.iphoneImports7d)} unit="回" />
          <Stat
            label="訪問（これまで）"
            value={num(d.visits.total)}
            unit="か所"
            note={`AIクエスト経由 ${num(d.visits.viaAiQuest)}・一覧から ${num(d.visits.viaList)}・${num(d.visits.municipalities)}市町`}
          />
        </div>
      </Card>
      <DailyCard daily={d.daily} />
      <StepSourceCard bySource={d.steps.bySource7d} />
      <TopSpotsCard spots={d.topSpots} />
      <MunicipalityCard rows={d.byMunicipality} />
    </>
  )
}

/** 直近 14 日。歩数は横棒でも見せる */
function DailyCard({ daily }: { daily: AdminDashboard['daily'] }) {
  const maxSteps = Math.max(1, ...daily.map((row) => row.steps))
  const rows = [...daily].reverse()
  return (
    <Card>
      <CardTitle>日ごとの利用（14日）</CardTitle>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b-2 border-ink">
              <th scope="col" className="py-1.5">日付</th>
              <th scope="col" className="py-1.5 text-right">使った人</th>
              <th scope="col" className="py-1.5 text-right">新規</th>
              <th scope="col" className="py-1.5 text-right">チェックイン</th>
              <th scope="col" className="py-1.5 pl-3">歩数</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.date} className="border-b border-ink/10">
                <td className="whitespace-nowrap py-1.5">
                  {formatMonthDay(row.date)}（{weekdayLabel(row.date)}）
                </td>
                <td className="py-1.5 text-right font-bold">{num(row.activeUsers)}</td>
                <td className="py-1.5 text-right">{num(row.newUsers)}</td>
                <td className="py-1.5 text-right">{num(row.checkIns)}</td>
                <td className="py-1.5 pl-3">
                  <div className="flex items-center gap-2">
                    <span className="block h-3 rounded-sm bg-mikan-500" style={{ width: `${Math.round((row.steps / maxSteps) * 80)}px` }} />
                    <span className="whitespace-nowrap">{num(row.steps)}</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  )
}

function StepSourceCard({ bySource }: { bySource: Record<string, number> }) {
  const entries = Object.entries(bySource).sort((a, b) => b[1] - a[1])
  const total = entries.reduce((sum, [, steps]) => sum + steps, 0)
  return (
    <Card>
      <CardTitle>歩数の取得元（7日）</CardTitle>
      {entries.length === 0 ? (
        <p className="text-ink-soft">まだ記録がありません。</p>
      ) : (
        <ul className="space-y-1.5">
          {entries.map(([source, steps]) => (
            <li key={source} className="flex justify-between gap-2 rounded-lg bg-cream px-3 py-2">
              <span>{SOURCE_LABELS[source] ?? source}</span>
              <span className="font-bold">
                {num(steps)}歩{total > 0 && <span className="ml-1 text-sm font-normal text-ink-soft">（{Math.round((steps / total) * 100)}%）</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

function TopSpotsCard({ spots }: { spots: AdminDashboard['topSpots'] }) {
  return (
    <Card>
      <CardTitle>よく訪れられた観光地</CardTitle>
      {spots.length === 0 ? (
        <p className="text-ink-soft">まだ訪問がありません。</p>
      ) : (
        <ol className="space-y-1.5">
          {spots.map((spot, index) => (
            <li key={spot.spotId} className="flex items-center justify-between gap-2 rounded-lg bg-cream px-3 py-2">
              <span className="flex min-w-0 items-center gap-2">
                <span className="font-pixel">{index + 1}</span>
                <TierMikans tier={spot.tier} size={12} />
                <span className="min-w-0">
                  <span className="block truncate font-bold">{spot.name}</span>
                  <span className="block text-xs text-ink-soft">{spot.municipality}</span>
                </span>
              </span>
              <span className="shrink-0 text-right text-sm">
                <span className="block font-bold">{num(spot.visits)}人</span>
                <span className="block text-xs text-ink-soft">AI経由 {num(spot.viaAiQuest)}</span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  )
}

function MunicipalityCard({ rows }: { rows: AdminDashboard['byMunicipality'] }) {
  const max = Math.max(1, ...rows.map((row) => row.visits))
  return (
    <Card>
      <CardTitle>市町ごとのチェックイン（30日）</CardTitle>
      {rows.length === 0 ? (
        <p className="text-ink-soft">まだチェックインがありません。</p>
      ) : (
        <ul className="space-y-1">
          {rows.map((row) => (
            <li key={row.municipality} className="grid grid-cols-[6rem_1fr_auto] items-center gap-2 text-sm">
              <span className="truncate">{row.municipality}</span>
              <span className="block h-3 rounded-sm bg-seto-400" style={{ width: `${Math.max(4, Math.round((row.visits / max) * 100))}%` }} />
              <span className="font-bold">{num(row.visits)}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

// ---------- 利用者を調べる ----------

function UserLookupCard({ admin }: { admin: AdminApi }) {
  const [code, setCode] = useState('')
  const [result, setResult] = useState<AdminUserLookup | null>(null)
  const find = useAction(async (friendCode: string) => setResult(await admin.findUser(friendCode)))
  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (code.trim()) void find.run(code)
  }
  return (
    <Card>
      <CardTitle>利用者を調べる</CardTitle>
      <form onSubmit={onSubmit} className="flex items-end gap-2">
        <label className="flex-1">
          <span className="text-sm font-bold">フレンドID</span>
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="ABCD-2345"
            autoCapitalize="characters"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="search"
            maxLength={12}
            className="mt-1 block min-h-12 w-full rounded-xl border-[3px] border-ink bg-white px-3 font-pixel text-lg tracking-widest"
          />
        </label>
        <button type="submit" disabled={find.pending || !code.trim()} className="rpg-button bg-white disabled:opacity-60">
          調べる
        </button>
      </form>
      {find.error && (
        <div className="mt-2">
          <ActionError message={find.error} />
        </div>
      )}
      {result && <UserLookupResult result={result} />}
      {result?.found && result.profile && <RenameUserForm admin={admin} profile={result.profile} onDone={setResult} />}
      <p className="mt-3 text-xs text-ink-soft">位置の記録はサーバーに残さないため、ここにも出ません。</p>
    </Card>
  )
}

/** 不適切な名前を直す（直した名前は、本人が次に変えるまで残る） */
function RenameUserForm({
  admin,
  profile,
  onDone,
}: {
  admin: AdminApi
  profile: NonNullable<AdminUserLookup['profile']>
  onDone: (result: AdminUserLookup) => void
}) {
  const [name, setName] = useState('')
  const [done, setDone] = useState<string | null>(null)
  const rename = useAction(async () => {
    const result = await admin.renameUser(profile.friendCode, name)
    onDone(result)
    setDone(`「${result.profile?.username ?? name}」に直しました。`)
    setName('')
  })
  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    if (window.confirm(`「${profile.username}」を「${name.trim()}」に直しますか？\n本人が次に変えるまで、この名前のままになります。`)) void rename.run()
  }
  return (
    <form onSubmit={onSubmit} className="mt-4 rounded-xl border-2 border-ink/15 bg-white p-3">
      <p className="font-bold">不適切な名前を直す</p>
      <p className="mt-1 text-xs text-ink-soft">ランキングやフレンドに出る名前（ユーザー名）を変えます。本人が次に変えるまで、この名前のままです。</p>
      <div className="mt-2 flex items-end gap-2">
        <label className="min-w-0 flex-1">
          <span className="text-sm font-bold">新しいユーザー名（12文字まで）</span>
          <input
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              setDone(null)
            }}
            maxLength={12}
            autoComplete="off"
            placeholder="ぼうけんしゃ"
            className="mt-1 block min-h-12 w-full rounded-xl border-[3px] border-ink bg-white px-3 text-lg"
          />
        </label>
        <button type="submit" disabled={rename.pending || !name.trim()} className="rpg-button bg-white disabled:opacity-60">
          直す
        </button>
      </div>
      {rename.error && (
        <div className="mt-2">
          <ActionError message={rename.error} />
        </div>
      )}
      {done && (
        <p role="status" className="mt-2 text-sm font-bold text-leaf-700">
          {done}
        </p>
      )}
    </form>
  )
}

function UserLookupResult({ result }: { result: AdminUserLookup }) {
  if (!result.found || !result.profile) {
    return <p className="mt-3 font-bold">このフレンドIDの利用者は見つかりませんでした。</p>
  }
  const { profile, balance } = result
  const items: [string, string][] = [
    ['登録した日', formatDateTime(profile.createdAt)],
    ['最後に使った日', result.lastActive ? `${formatMonthDay(result.lastActive)}（${weekdayLabel(result.lastActive)}）` : 'まだ'],
    ['使った日数', `${num(result.activeDays ?? 0)}日`],
    ['1日の目標', `${num(profile.dailyGoal)}歩`],
    ['コイン', balance ? num(balance.balance) : '-'],
    ['みかんポイント', balance ? num(balance.mikanPoints) : '-'],
    ['訪れたスポット', `${num(result.visits ?? 0)}か所`],
    ['チェックイン（7日）', `${num(result.checkIns7d ?? 0)}回`],
    ['フレンド', `${num(result.friends ?? 0)}人`],
    ['ガチャ', `${num(result.gachaDraws ?? 0)}回`],
    ['iPhoneの最後の取り込み', result.lastIphoneImport ? formatDateTime(result.lastIphoneImport) : 'まだ'],
    ['愛媛県ランキング', profile.ehimeRankingOptIn ? '参加' : '不参加'],
  ]
  return (
    <div className="mt-3 space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-pixel text-xl">{profile.username || '（名前なし）'}</span>
        <span className="font-pixel tracking-widest text-ink-soft">{formatFriendCode(profile.friendCode)}</span>
        {profile.isAdmin && <Badge tone="mikan">管理者</Badge>}
        {profile.isTester && !profile.isAdmin && <Badge tone="seto">テスト用</Badge>}
        {profile.isDemo && !profile.isAdmin && !profile.isTester && <Badge tone="gray">集計に入れない</Badge>}
        {!profile.onboarded && <Badge tone="gray">キャラ未作成</Badge>}
      </div>
      <dl className="grid grid-cols-2 gap-2">
        {items.map(([label, value]) => (
          <div key={label} className="rounded-xl bg-cream p-2.5">
            <dt className="text-xs text-ink-soft">{label}</dt>
            <dd className="font-bold">{value}</dd>
          </div>
        ))}
      </dl>
      <div>
        <p className="text-sm font-bold">歩数（7日）</p>
        {(result.steps7d ?? []).length === 0 ? (
          <p className="text-sm text-ink-soft">記録がありません。</p>
        ) : (
          <table className="mt-1 w-full text-left text-sm">
            <tbody>
              {[...(result.steps7d ?? [])].reverse().map((row) => (
                <tr key={row.date} className="border-b border-ink/10">
                  <td className="py-1">
                    {formatMonthDay(row.date)}（{weekdayLabel(row.date)}）
                  </td>
                  <td className="py-1 text-right font-bold">{num(row.steps)}</td>
                  <td className="py-1 text-right text-ink-soft">{SOURCE_LABELS[row.source] ?? row.source}</td>
                  <td className="py-1 text-right text-ink-soft">{VERIFICATION_LABELS[row.verification] ?? row.verification}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

// ---------- テスト用の操作 ----------

/** テスト用の操作を画面に出す切り替え。管理者には ABCD-2345 の受け取りも出す（admin がないテスト用のアカウントには出さない） */
function TestModeCard({ admin }: { admin?: AdminApi }) {
  return (
    <Card className="border-dashed bg-seto-50">
      <CardTitle aside={<Badge tone="seto">{admin ? '管理者' : 'テスト用'}</Badge>}>デモモード</CardTitle>
      <DemoModeToggle />
      {admin && <PresenterCodeSection admin={admin} />}
    </Card>
  )
}

function PresenterCodeSection({ admin }: { admin: AdminApi }) {
  const { session } = useSession()
  const take = useAction(async () => {
    await admin.takePresenterCode()
    window.location.reload()
  })
  const isPresenter = session.profile.friendCode.replace('-', '') === 'ABCD2345'
  const onTake = () => {
    if (window.confirm('発表用のフレンドID（ABCD-2345）を、このアカウントに移します。いま持っている人のフレンドIDは新しいものに変わります。よろしいですか？')) {
      void take.run()
    }
  }
  return (
      <div className="mt-3 border-t border-ink/10 pt-3">
        <p className="text-sm">
          発表用のフレンドID：<span className="font-pixel tracking-widest">ABCD-2345</span>
          {isPresenter ? '（このアカウント）' : ''}
        </p>
        <p className="mt-1 text-xs text-ink-soft">このIDに届いたフレンド申請は自動で承認されます。審査員の方に追加してもらうときに使います。</p>
        {!isPresenter && (
          <button type="button" onClick={onTake} disabled={take.pending} className="rpg-button mt-2 w-full bg-white disabled:opacity-60">
            ABCD-2345 を自分にする
          </button>
        )}
        {take.error && (
          <div className="mt-2">
            <ActionError message={take.error} />
          </div>
        )}
      </div>
  )
}

// ---------- 管理者の決まり ----------

function AdminRulesCard() {
  return (
    <Card>
      <CardTitle>管理者の決まり</CardTitle>
      <ul className="space-y-1.5 text-sm">
        <li>・キャラクターの名前を「admin」、ユーザー名を合言葉にすると管理者になります（キャラクター作成か、マイページの「名前・見た目を変える」）。ユーザー名は「admin」として保存し、合言葉は残しません。</li>
        <li>・キャラクターの名前とユーザー名を、どちらも「demo」か「デモ」にすると、テスト用のアカウントになります。テスト用の操作だけが使え、集計や利用者は見られません。</li>
        <li>・管理者とテスト用のアカウントの歩数・訪問は、ランキングと集計に入りません。</li>
        <li>・テスト用の操作（歩数・コインの追加、現地にいるものとしてのチェックイン）は、サーバーが確かめてから受け付けます。効くのは自分のアカウントだけです。</li>
      </ul>
      <p className="mt-3 text-sm font-bold">合言葉を作る / 使えなくする（SQL Editor）</p>
      <pre className="mt-1 whitespace-pre-wrap break-all rounded-lg bg-ink p-2 text-xs text-white">
        {`select public.admin_new_passphrase();\nselect public.admin_new_passphrase(false);`}
      </pre>
      <p className="mt-1 text-xs text-ink-soft">作り直すと、前の合言葉は使えなくなります（いまの管理者はそのまま）。</p>
      <p className="mt-3 text-sm font-bold">フレンドIDで管理者にする / やめる（SQL Editor）</p>
      <pre className="mt-1 whitespace-pre-wrap break-all rounded-lg bg-ink p-2 text-xs text-white">
        {`select public.admin_grant('XXXX-XXXX');\nselect public.admin_grant('XXXX-XXXX', false);`}
      </pre>
    </Card>
  )
}
