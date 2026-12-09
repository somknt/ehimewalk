import { useState } from 'react'
import { Toggle } from '../../components/forms'
import { isTestModeOn, setTestMode } from './testMode'

/** デモモードの切り替え（管理者ツールとマイページ）。切り替えたら画面を読み直す */
export function DemoModeToggle() {
  const [on] = useState(isTestModeOn)
  return (
    <Toggle
      label="デモモード"
      description="ホームの歩数の追加、スポットの「テスト：着いた」「テスト：現地にいるものとしてチェックイン」、操作ガイドが出ます。この端末だけの設定です。"
      checked={on}
      onChange={(checked) => {
        setTestMode(checked)
        // 各画面は読み込むときに一度だけ見るため、読み直す
        window.location.reload()
      }}
    />
  )
}
