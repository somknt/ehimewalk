import { Link, Navigate, useLocation, useSearchParams } from 'react-router'
import { Tabs } from '../components/Tabs'
import { PageTitle } from '../components/ui'
import { AndroidStepsGuide } from '../features/stepConnect/AndroidStepsGuide'
import { IphoneStepsGuide } from '../features/stepConnect/IphoneStepsGuide'
import { initialOs, STEP_CONNECT_PATH, type PhoneOs } from '../features/stepConnect/stepConnect'

const TABS: { id: PhoneOs; label: string }[] = [
  { id: 'iphone', label: 'iPhone' },
  { id: 'android', label: 'Android' },
]

/**
 * 歩数計連携：iPhone・Android の、アプリを閉じていた間の歩数の取り込み（ホームの「歩数計連携」から開く）。
 * はじめは使っているスマホの説明を開く。左右のスワイプでも切り替えられる
 */
export function StepsConnectPage() {
  const [params, setParams] = useSearchParams()
  const os = initialOs(params.get('os'))
  return (
    <div className="space-y-4">
      <Link to="/" className="inline-block font-bold text-seto-700 underline">
        ← ホームへもどる
      </Link>
      <PageTitle lead="スマホが一日中数えている歩数を、アプリを閉じていた間の分も取り込めます。お使いのスマホを選んでください。">歩数計連携</PageTitle>
      <Tabs label="スマホの種類" tabs={TABS} active={os} onChange={(id) => setParams({ os: id }, { replace: true })} tour="step-connect-os" swipeable>
        {os === 'iphone' ? <IphoneStepsGuide result={params.get('result')} /> : <AndroidStepsGuide />}
      </Tabs>
    </div>
  )
}

/**
 * 前の場所（/steps/iphone）。iPhone のショートカットは、取り込みのあとここへ戻ってくる（?result=…）ので、
 * 消さずに、iPhone の説明を開いた歩数計連携の画面へつなぐ
 */
export function IphoneStepsRedirect() {
  const { search } = useLocation()
  const params = new URLSearchParams(search)
  params.set('os', 'iphone')
  return <Navigate to={`${STEP_CONNECT_PATH}?${params.toString()}`} replace />
}
