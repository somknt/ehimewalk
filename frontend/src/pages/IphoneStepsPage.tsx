import { useCallback, useEffect, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import { api } from '../api'
import { ActionError, Badge, Card, CardTitle, ErrorMessage, LoadingCards, PageTitle } from '../components/ui'
import { IphoneImportButton } from '../features/iphoneSteps/IphoneImportButton'
import { daysSinceImport, isIosDevice, markShortcutSetupDone, SHORTCUT_NAME, SHORTCUT_SHARE_URL } from '../features/iphoneSteps/shortcut'
import { useAsyncData } from '../hooks/useAsyncData'

const fmt = (n: number) => n.toLocaleString('ja-JP')
const formatDateTime = (iso: string) =>
  new Intl.DateTimeFormat('ja-JP', { timeZone: 'Asia/Tokyo', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(
    new Date(iso),
  )

/** ショートカットから戻ってきたときのお知らせ（?result=success / cancel / error） */
function ReturnBanner({ result, imported }: { result: string | null; imported: boolean }) {
  if (result === 'success' && imported) {
    return (
      <p role="status" className="rounded-xl border-[3px] border-leaf-600 bg-leaf-50 px-3 py-2 font-bold text-leaf-700">
        取り込みました。ホームの歩数とみかんポイントに反映されています。
      </p>
    )
  }
  if (result === 'cancel') return <ActionError message="取り込みを取り消しました。もう一度ボタンを押すと、やり直せます。" />
  if (result === 'error' || result === 'success') {
    return <ActionError message="取り込めませんでした。下の「うまくいかないとき」を見て、もう一度お試しください。" />
  }
  return null
}

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full border-[3px] border-ink bg-mikan-400 font-pixel" aria-hidden="true">
        {n}
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="font-bold">
          <span className="sr-only">手順{n}：</span>
          {title}
        </h3>
        <div className="mt-1 space-y-2 text-sm">{children}</div>
      </div>
    </li>
  )
}

function Faq({ q, children }: { q: string; children: ReactNode }) {
  return (
    <details className="rounded-lg bg-cream px-3 py-2">
      <summary className="cursor-pointer font-bold">{q}</summary>
      <div className="mt-2 space-y-1 text-sm">{children}</div>
    </details>
  )
}

/**
 * iPhone の歩数の取り込み（設定の案内と、取り込みのボタン）。
 * iPhone の「ヘルスケア」が一日中数えている歩数を、iPhone の「ショートカット」で読んで送ってもらう（無料・回数の制限なし）
 */
export function IphoneStepsPage() {
  const [params] = useSearchParams()
  const result = params.get('result')
  // 読み込んだ時刻も持つ（「何日たったか」「いま取り込めたか」の判定に使う）
  const loader = useCallback(async () => ({ ...(await api.getStepImportStatus()), loadedAt: Date.now() }), [])
  const { state, reload } = useAsyncData(loader)
  const ios = isIosDevice()
  const mock = api.mode === 'mock'

  const status = state.status === 'ready' ? state.data : null
  const since = status ? daysSinceImport(status.lastImportedAt, new Date(status.loadedAt)) : null
  useEffect(() => {
    if (status?.lastImportedAt) markShortcutSetupDone()
  }, [status?.lastImportedAt])
  // 戻ってきたときに「取り込めた」と言えるのは、この 10 分のうちに取り込んだときだけ
  const importedJustNow = status?.lastImportedAt ? status.loadedAt - Date.parse(status.lastImportedAt) < 10 * 60_000 : false

  return (
    <div className="space-y-4">
      <Link to="/" className="inline-block font-bold text-seto-700 underline">
        ← ホームへもどる
      </Link>
      <PageTitle lead="iPhoneの「ヘルスケア」が一日中数えている歩数を、アプリを閉じていた間の分も取り込めます（アプリを開いた日と、その次の日の分）。無料で、回数の制限もありません。">
        iPhoneの歩数を取り込む
      </PageTitle>

      {state.status === 'ready' && <ReturnBanner result={result} imported={importedJustNow} />}

      {!ios && (
        <p className="rounded-xl border-2 border-seto-600 bg-seto-50 px-3 py-2 text-sm">
          この画面は iPhone 向けです。iPhone の Safari で開いてください。Android は、アプリ版で歩数を自動で取り込めるよう準備しています。
        </p>
      )}
      {mock && (
        <p className="rounded-xl border-2 border-seto-600 bg-seto-50 px-3 py-2 text-sm">
          いまはお試し版（データがこの端末だけ）で動いています。iPhone の歩数の取り込みは、公開版（ehime-walk.vercel.app）で使えます。
        </p>
      )}

      <Card>
        <CardTitle aside={status?.lastImportedAt ? <Badge tone="leaf">設定ずみ</Badge> : <Badge tone="gray">まだ</Badge>}>取り込みの状況</CardTitle>
        {state.status === 'loading' && <LoadingCards count={1} />}
        {state.status === 'error' && <ErrorMessage message={state.message} onRetry={reload} />}
        {status && (
          <>
            {status.lastImportedAt ? (
              <dl className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 rounded-lg bg-cream px-3 py-2">
                  <dt className="text-sm text-ink-soft">最後に取り込んだ時刻</dt>
                  <dd className="font-bold">{formatDateTime(status.lastImportedAt)}</dd>
                </div>
                <div className="flex items-center justify-between gap-2 rounded-lg bg-cream px-3 py-2">
                  <dt className="text-sm text-ink-soft">そのときの今日の歩数</dt>
                  <dd className="font-bold">{fmt(status.lastTodaySteps ?? 0)} 歩</dd>
                </div>
              </dl>
            ) : (
              <p className="text-sm">まだ取り込んでいません。はじめての方は、下の「はじめての設定」から進めてください。</p>
            )}
            {since !== null && since >= 1 && (
              <p className="mt-2 rounded-lg border-2 border-mikan-600 bg-mikan-50 px-3 py-2 text-sm font-bold text-mikan-800">
                {since}日間取り込んでいません。アプリを2日続けて開かないと、その間の歩数は数えられません。毎日アプリを開いて取り込みましょう。
              </p>
            )}
            <div className="mt-3">
              <IphoneImportButton onReturned={reload} />
            </div>
            <p className="mt-2 text-xs text-ink-soft">
              何回押しても大丈夫です。同じ日の歩数は大きいほうの値で上書きされ、二重には数えません。数えるのは、登録した日から後の、アプリを開いた日とその次の日の歩数です（100歩で1みかんポイント）。
            </p>
          </>
        )}
      </Card>

      <Card>
        <CardTitle>はじめての設定（1回だけ・2〜3分）</CardTitle>
        <ol className="space-y-4">
          <Step n={1} title="ショートカットを追加する">
            <p>
              下のボタンを押すと、iPhone の「ショートカット」アプリが開きます。「ショートカットを追加」を押してください。ショートカットは iPhone に最初から入っている、Apple の無料のアプリです。
            </p>
            {SHORTCUT_SHARE_URL ? (
              <a
                href={SHORTCUT_SHARE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="rpg-button block w-full bg-seto-500 text-center text-white [text-shadow:1px_1px_0_var(--color-ink)]"
              >
                ショートカットを追加
              </a>
            ) : (
              <p className="rounded-lg border-2 border-dashed border-gray-400 bg-gray-50 px-3 py-2 font-bold text-gray-700">
                配布用のリンクを準備しています。もうしばらくお待ちください。
              </p>
            )}
            <p className="text-xs text-ink-soft">名前は「{SHORTCUT_NAME}」のまま変えないでください（アプリが名前で呼び出します）。</p>
          </Step>
          <Step n={2} title="取り込んでみる（はじめての許可）">
            <p>上の「iPhoneの歩数を取り込む」を押します。はじめてのときだけ、iPhone が確認を出します。</p>
            <ul className="list-disc space-y-1 pl-5">
              <li>
                「ヘルスケア」へのアクセス：<b>「歩数」をオン</b>にして「許可」
              </li>
              <li>
                歩数の送信の確認：<b>「常に許可」</b>（次から確認が出なくなります）
              </li>
            </ul>
          </Step>
          <Step n={3} title="完了">
            <p>「今日の歩数 ○○ 歩を取り込みました」と出たら設定は完了です。2回目からは、ホームの「iPhone歩数」を押すだけで取り込めます。</p>
          </Step>
        </ol>
      </Card>

      <Card>
        <CardTitle>うまくいかないとき</CardTitle>
        <div className="space-y-2">
          <Faq q="「ショートカットが見つかりません」と出る">
            <p>手順1でショートカットを追加してください。追加したあとで名前を変えた場合は、「{SHORTCUT_NAME}」に戻してください。</p>
          </Faq>
          <Faq q="歩数が 0 歩のまま・「歩数を読み取れませんでした」と出る">
            <p>iPhone の「設定」→「ヘルスケア」→「データアクセスとデバイス」→「ショートカット」で、「歩数」をオンにしてください。</p>
          </Faq>
          <Faq q="「使用済み」「時間がたった」と出る">
            <p>取り込みは、ボタンを押すたびに新しく準備します。このアプリに戻って、もう一度ボタンを押してください。</p>
          </Faq>
          <Faq q="取り込んだあと、このアプリに戻らない">
            <p>ホーム画面に追加したアプリから使っているときは、自動では戻りません。画面の左上の「◀︎」か、アプリの切り替えで戻ってください。歩数は送られています。</p>
          </Faq>
        </div>
      </Card>

      <Card>
        <CardTitle>送る情報</CardTitle>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>送るのは、直近7日の日付ごとの歩数だけです。位置や、ほかの健康のデータは送りません。</li>
          <li>アプリを閉じていた間の歩数も、iPhone のヘルスケアの記録から取り込めます。</li>
          <li>取り込んだ歩数は、ほかの歩数と同じく「推定の歩数」として扱います。</li>
        </ul>
      </Card>
    </div>
  )
}
