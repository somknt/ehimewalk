// 歩数計連携の Android の説明。
// 方法1：EhimeWalk の Android アプリ（ヘルスコネクトの歩数を読む。アプリを閉じていた間の分も入る。docs/android-app.md）
// 方法2：ブラウザ（Chrome）のまま使う（アプリの画面を開いている間だけ、スマホのセンサーで数える）
import { useEffect, useState } from 'react'
import {
  getHealthConnectState,
  isAndroidApp,
  requestHealthConnectPermission,
  type HealthConnectState,
} from '../../api/stepProviders/healthConnectStepProvider'
import { ActionError, Badge, Card, CardTitle } from '../../components/ui'
import { PedometerChip } from '../home/HomeControls'
import { Faq, Note, Step } from './GuideParts'
import { ANDROID_APK_URL, isAndroidDevice } from './stepConnect'

/** Android アプリの中で開いたとき：ヘルスコネクトの状態と、歩数の許可のボタン */
function AppStatusCard({ onGranted }: { onGranted?: () => void }) {
  const [state, setState] = useState<HealthConnectState | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    let alive = true
    void getHealthConnectState().then((s) => alive && setState(s))
    return () => {
      alive = false
    }
  }, [])
  const ask = async () => {
    setError(null)
    try {
      if (await requestHealthConnectPermission()) {
        setState('ready')
        onGranted?.()
      } else {
        setError('歩数の読み取りが許可されませんでした。もう一度押して、「歩数」をオンにしてください。')
      }
    } catch {
      setError('ヘルスコネクトを開けませんでした。下の手順2を確かめてください。')
    }
  }
  return (
    <Card>
      <CardTitle aside={state === 'ready' ? <Badge tone="leaf">設定ずみ</Badge> : <Badge tone="gray">まだ</Badge>}>このアプリの状況</CardTitle>
      {state === null && <p className="text-sm text-ink-soft">確かめています…</p>}
      {state === 'ready' && (
        <p className="text-sm">ヘルスコネクトの歩数を使っています。アプリを開くたびに、閉じていた間の歩数も自動で取り込みます。</p>
      )}
      {state === 'needs_permission' && (
        <>
          <p className="text-sm">まだ歩数の読み取りを許可していません。下のボタンを押して、「歩数」をオンにしてください。</p>
          <button
            type="button"
            onClick={() => void ask()}
            className="rpg-button mt-3 w-full bg-leaf-500 text-white [text-shadow:1px_1px_0_var(--color-ink)]"
          >
            歩数を許可する
          </button>
        </>
      )}
      {state === 'unavailable' && (
        <p className="text-sm">
          ヘルスコネクトが見つかりません。Android 9〜13 の方は、Google Play から「ヘルスコネクト」を入れてから、このアプリを開き直してください。Android 8
          以下では使えないので、アプリを開いている間だけ、スマホのセンサーで数えます。
        </p>
      )}
      {error && (
        <div className="mt-2">
          <ActionError message={error} />
        </div>
      )}
    </Card>
  )
}

export function AndroidStepsGuide({ onGranted }: { onGranted?: () => void }) {
  const inApp = isAndroidApp()
  return (
    <div className="space-y-4">
      <p className="text-sm">
        Androidのスマホが一日中数えている歩数（ヘルスコネクト）を、アプリを閉じていた間の分も取り込めます。EhimeWalk の Android アプリが必要です。
      </p>
      {!isAndroidDevice() && <Note>この説明は Android 向けです。Android のスマホで開いてください。</Note>}
      {inApp && <AppStatusCard onGranted={onGranted} />}

      <Card>
        <CardTitle aside={<Badge tone="leaf">おすすめ</Badge>}>方法1：EhimeWalk の Android アプリ</CardTitle>
        <p className="mb-3 text-sm">アプリを閉じていた間も、スマホが一日中数えている歩数を取り込めます。</p>
        <ol className="space-y-4">
          <Step n={1} title="アプリを入れる">
            {inApp ? (
              <p>このアプリです。次の手順へ進んでください。</p>
            ) : (
              <>
                <p>下の「Androidアプリをダウンロード」を押します。「提供元不明のアプリ」の確認が出たら、許可してください。</p>
                {ANDROID_APK_URL ? (
                  <a
                    href={ANDROID_APK_URL}
                    className="rpg-button block w-full bg-seto-500 text-center text-white [text-shadow:1px_1px_0_var(--color-ink)]"
                  >
                    Androidアプリをダウンロード
                  </a>
                ) : (
                  <p className="rounded-lg border-2 border-dashed border-gray-400 bg-gray-50 px-3 py-2 font-bold text-gray-700">
                    Androidアプリは準備中です。それまでは、下の「方法2」で使ってください。
                  </p>
                )}
              </>
            )}
          </Step>
          <Step n={2} title="ヘルスコネクトを確かめる">
            <p>Android 14 以降は、最初から入っています。Android 9〜13 の方は、Google Play から「ヘルスコネクト」を入れてください。</p>
          </Step>
          <Step n={3} title="歩数を許可する">
            <p>
              アプリを開き、ホームの「歩数を許可」{inApp ? '（またはこの画面の「歩数を許可する」）' : ''}を押します。ヘルスコネクトの画面で<b>「歩数」をオン</b>にして、「許可」を押します。
            </p>
          </Step>
          <Step n={4} title="完了">
            <p>ホームの今日の歩数が、ヘルスコネクトの歩数と同じになれば完了です。次からは、アプリを開くだけで自動で取り込みます。</p>
          </Step>
        </ol>
      </Card>

      <Card>
        <CardTitle>方法2：ブラウザ（Chrome）のまま使う</CardTitle>
        <p className="text-sm">
          アプリの画面を開いている間だけ、スマホのセンサーで歩数を数えます。閉じている間の歩数は数えられません。ホームの「計測をはじめる」を押して使ってください。
        </p>
        <p className="mt-2 flex items-center gap-2 text-sm">
          いまの状態：
          <PedometerChip onSynced={() => undefined} />
        </p>
      </Card>

      <Card>
        <CardTitle>うまくいかないとき</CardTitle>
        <div className="space-y-2">
          <Faq q="「歩数を許可」が出ない">
            <p>ヘルスコネクトが入っていないか、Android 8 以下です。手順2を確かめてください。</p>
          </Faq>
          <Faq q="歩数が 0 歩のまま">
            <p>ヘルスコネクトのアプリ →「アプリの権限」→「EhimeWalk」で、「歩数」をオンにしてください。</p>
            <p>
              Android 9〜13 では、Google Fit や Samsung Health などのアプリで、ヘルスコネクトに歩数を書き込む設定もオンにしてください（ヘルスコネクトは、それらのアプリが記録した歩数を読みます）。
            </p>
          </Faq>
          <Faq q="アプリ版とブラウザ版のデータ">
            <p>アプリ版とブラウザ版では、データが別々になります。どちらか一方で使ってください。</p>
          </Faq>
        </div>
      </Card>

      <Card>
        <CardTitle>送る情報</CardTitle>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>送るのは、日付ごとの歩数だけです。位置や、ほかの健康のデータは読みません。</li>
          <li>ヘルスコネクトの記録は消しません（ほかのアプリのデータでもあるため）。</li>
          <li>取り込んだ歩数は、ほかの歩数と同じく「推定の歩数」として扱います。</li>
        </ul>
      </Card>
    </div>
  )
}
