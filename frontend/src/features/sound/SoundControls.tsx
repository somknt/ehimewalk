import { ChoiceGroup, Toggle } from '../../components/forms'
import { PixelArt, type PixelLayer } from '../../components/PixelArt'
import { Card, CardTitle } from '../../components/ui'
import { playSound } from './sound'
import { soundSettings, useSoundSettings, type SoundVolume } from './soundSettings'

const icon = (rows: string[]): PixelLayer => ({ rows, palette: { X: 'currentColor' } })
const SPEAKER_ON = icon(['...X....', '..XX..X.', 'XXXX...X', 'XXXX.X.X', 'XXXX.X.X', 'XXXX...X', '..XX..X.', '...X....'])
const SPEAKER_OFF = icon(['...X....', '..XX....', 'XXXX....', 'XXXXX.X.', 'XXXX.X..', 'XXXXX.X.', '..XX....', '...X....'])

/** 画面右上の「音を消す・出す」ボタン */
export function SoundToggleButton({ className = '' }: { className?: string }) {
  const { muted } = useSoundSettings()
  return (
    <button
      type="button"
      data-sound="none"
      aria-pressed={!muted}
      aria-label={muted ? '音を出す（いまは消音）' : '音を消す（いまは音あり）'}
      title={muted ? '音を出す' : '音を消す'}
      onClick={() => {
        soundSettings.update({ muted: !muted })
        if (muted) window.setTimeout(() => playSound('toggle'), 60)
      }}
      className={`flex size-10 shrink-0 items-center justify-center rounded-full border-[3px] border-ink bg-white shadow-[0_2px_0_0_var(--color-ink)] ${
        muted ? 'text-ink-soft' : 'text-mikan-700'
      } ${className}`}
    >
      <PixelArt width={8} height={8} layers={[muted ? SPEAKER_OFF : SPEAKER_ON]} style={{ width: 22, height: 22 }} />
    </button>
  )
}

const VOLUME_OPTIONS: { value: SoundVolume; label: string }[] = [
  { value: 'low', label: '小' },
  { value: 'mid', label: '中' },
  { value: 'high', label: '大' },
]

/** マイページの音の設定（この端末だけに保存） */
export function SoundSettingsCard() {
  const s = useSoundSettings()
  return (
    <Card>
      <CardTitle>音</CardTitle>
      {s.muted && (
        <p className="mb-2 rounded-lg bg-mikan-50 px-3 py-2 text-sm font-bold text-mikan-800">
          いまは消音中です。画面右上のスピーカーのボタンで音を出せます。
        </p>
      )}
      <div className="divide-y divide-ink/10">
        <Toggle
          label="効果音"
          description="ボタン・コイン・ガチャ・チェックインなどの音"
          checked={s.se}
          onChange={(se) => soundSettings.update({ se })}
        />
        <Toggle label="BGM" description="ホームと冒険の画面で、それぞれの曲が流れます" checked={s.bgm} onChange={(bgm) => soundSettings.update({ bgm })} />
      </div>
      <div className="mt-3">
        <ChoiceGroup
          legend="音の大きさ"
          options={VOLUME_OPTIONS}
          value={s.volume}
          onChange={(volume) => {
            soundSettings.update({ volume })
            window.setTimeout(() => playSound('coin'), 60)
          }}
        />
      </div>
      <button type="button" data-sound="gachaSR" className="rpg-button mt-3 w-full bg-white text-base">
        試しに鳴らす
      </button>
      <p className="mt-2 text-xs text-ink-soft">
        設定はこの端末だけに保存されます。iPhone は、本体の消音スイッチがオンのときは音が出ません。
      </p>
    </Card>
  )
}
