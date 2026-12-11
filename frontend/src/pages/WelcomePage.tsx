import { useState, useSyncExternalStore, type FormEvent } from 'react'
import { Navigate } from 'react-router'
import { api } from '../api'
import { TextField } from '../components/forms'
import { Card } from '../components/ui'
import { STARTER_BOTTOM_IDS, STARTER_EQUIPMENT, STARTER_TOP_IDS, getItem } from '../data/items'
import type { Appearance, Character } from '../domain/types'
import { AppearanceFields } from '../features/character/AppearanceFields'
import { CharacterAvatar } from '../features/character/CharacterAvatar'
import { pedometer } from '../features/pedometer/pedometer'
import { playSound } from '../features/sound/sound'
import { SoundToggleButton } from '../features/sound/SoundControls'
import { isTesterOnly, setTestMode } from '../features/admin/testMode'
import { tourStore } from '../features/tour/tourStore'
import { useAction } from '../hooks/useAction'
import { useSession } from '../session/sessionContext'

/** 服の選択肢。選んだ服を着たキャラクターで見せる */
function OutfitChoice({
  legend,
  ids,
  value,
  onChange,
  preview,
}: {
  legend: string
  ids: readonly string[]
  value: string
  onChange: (id: string) => void
  preview: (id: string) => Character
}) {
  return (
    <fieldset>
      <legend className="mb-2 font-bold">{legend}</legend>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
        {ids.map((id) => {
          const checked = id === value
          return (
            <label
              key={id}
              className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl border-[3px] p-2 text-center text-sm has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-seto-500 ${
                checked ? 'border-ink bg-mikan-100 font-bold' : 'border-ink/25 bg-white'
              }`}
            >
              <input type="radio" name={legend} className="sr-only" checked={checked} onChange={() => onChange(id)} />
              <CharacterAvatar character={preview(id)} scale={3} showBackground={false} showPet={false} className="h-16" />
              <span>{getItem(id)?.name}</span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

/** 画面が広い（md 以上）か。キャラの大きさを変えるため */
const WIDE = '(min-width: 768px)'
function useWide(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia?.(WIDE)
      media?.addEventListener('change', onChange)
      return () => media?.removeEventListener('change', onChange)
    },
    () => window.matchMedia?.(WIDE).matches ?? false,
  )
}

export function WelcomePage() {
  const { session, setSession } = useSession()
  const wide = useWide()
  // 1：名前とユーザー名 → 2：見た目と服（キャラを左、選ぶところを右に）
  const [step, setStep] = useState<'name' | 'look'>('name')
  const [nameError, setNameError] = useState('')
  const [username, setUsername] = useState('')
  const [characterName, setCharacterName] = useState('')
  const [appearance, setAppearance] = useState<Appearance>(session.character.appearance)
  const [topItemId, setTopItemId] = useState<string>(STARTER_TOP_IDS[0])
  const [bottomItemId, setBottomItemId] = useState<string>(STARTER_BOTTOM_IDS[0])

  const submit = useAction(async () => {
    const next = await api.completeOnboarding({ username, characterName, appearance, topItemId, bottomItemId })
    playSound('start')
    setSession(next)
    if (isTesterOnly()) {
      // テスト用のアカウント（名前とユーザー名が demo / デモ）：テスト用の操作を画面に出して、操作ガイドを始める
      setTestMode(true)
      tourStore.start()
    } else {
      // 操作ガイドは、ふつうの利用者には出さない（管理者は管理者ツールから始める）
      tourStore.stop()
    }
    // 移動は下の Navigate に任せる（作成済みになったら、ここで行き先を決める）
  })

  // 名前「admin」＋合言葉で管理者になったら、管理者ツールを開く（お試し版は、いつも管理者なのでホーム）
  if (session.profile.onboarded) return <Navigate to={api.mode === 'supabase' && api.admin ? '/admin' : '/'} replace />

  const character = (top = topItemId, bottom = bottomItemId): Character => ({
    name: characterName || 'あなたのキャラクター',
    appearance,
    equipped: { ...STARTER_EQUIPMENT, top, bottom },
  })

  const namesFilled = characterName.trim() !== '' && username.trim() !== ''

  const onNext = (event: FormEvent) => {
    event.preventDefault()
    if (!namesFilled) {
      setNameError('キャラクターの名前とユーザー名を入れてください。')
      return
    }
    setNameError('')
    setStep('look')
    window.scrollTo(0, 0)
  }

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    // ボタンを押したこの時点で、歩数の計測の許可を求めて計測を始める（iPhone はボタン操作の中でしか許可を求められない）
    if (namesFilled) void pedometer.start()
    void submit.run()
  }

  const header = (
    <header className="relative border-b-[3px] border-ink bg-mikan-500 px-12 py-4 text-center">
      <SoundToggleButton className="absolute top-3 right-3" />
      <h1 className="font-pixel text-xl text-white [text-shadow:2px_2px_0_var(--color-ink)] min-[420px]:text-2xl">EhimeWalk</h1>
      <p className="mt-1 font-pixel text-sm text-white [text-shadow:1px_1px_0_var(--color-ink)] min-[420px]:text-base">
        歩く楽しさが、健康と愛媛の未来をつくる。
      </p>
    </header>
  )

  if (step === 'name') {
    return (
      <div className="min-h-dvh bg-cream">
        {header}
        <form onSubmit={onNext} className="mx-auto max-w-md space-y-5 px-4 py-6">
          <p className="text-center text-ink-soft">いっしょに愛媛を冒険するキャラクターをつくろう！</p>
          <Card className="space-y-4">
            <h2 className="font-pixel text-lg">なまえ</h2>
            <TextField label="キャラクターの名前" value={characterName} onChange={setCharacterName} maxLength={12} hint="12文字まで" />
            <TextField
              label="ユーザー名（ランキングに表示）"
              value={username}
              onChange={setUsername}
              maxLength={12}
              hint="12文字まで。本名は入れないでください。"
            />
          </Card>
          {nameError && (
            <p role="alert" className="rounded-xl border-[3px] border-red-700 bg-red-50 p-3 font-bold text-red-800">
              {nameError}
            </p>
          )}
          <button type="submit" className="rpg-button w-full bg-mikan-500 text-xl text-white [text-shadow:1px_1px_0_var(--color-ink)]">
            つぎへ
          </button>
          <p className="text-center text-sm text-ink-soft">次の画面で、キャラクターの見た目と服を選びます。</p>
        </form>
      </div>
    )
  }

  return (
    <div className="min-h-dvh bg-cream">
      {header}

      {/* キャラは左に置いたまま（スクロールしても見える）、右で見た目と服を選ぶ */}
      <form
        onSubmit={onSubmit}
        className="mx-auto grid max-w-md grid-cols-[7rem_1fr] gap-3 px-4 py-6 md:max-w-4xl md:grid-cols-[1fr_1.3fr] md:gap-6"
      >
        <div className="sticky top-3 self-start md:top-6">
          <Card className="overflow-hidden p-0">
            <CharacterAvatar character={character()} scale={wide ? 10 : 6} animated className="h-36 pb-2 md:h-60 md:pb-3" />
            <p className="border-t-[3px] border-ink p-2 text-center font-pixel break-all md:p-3 md:text-xl">{character().name}</p>
          </Card>
          <button
            type="button"
            onClick={() => setStep('name')}
            className="mt-3 w-full rounded-xl border-[3px] border-ink bg-white px-2 py-2 text-sm font-bold md:text-base"
          >
            名前をなおす
          </button>
        </div>

        <div className="min-w-0 space-y-4 md:space-y-5">
          <Card className="max-md:p-3">
            <h2 className="mb-4 font-pixel text-lg">みため</h2>
            <AppearanceFields value={appearance} onChange={setAppearance} narrow={!wide} />
          </Card>

          <Card className="space-y-5 max-md:p-3">
            <h2 className="font-pixel text-lg">さいしょの服</h2>
            <OutfitChoice
              legend="上半身"
              ids={STARTER_TOP_IDS}
              value={topItemId}
              onChange={setTopItemId}
              preview={(id) => character(id, bottomItemId)}
            />
            <OutfitChoice
              legend="下半身"
              ids={STARTER_BOTTOM_IDS}
              value={bottomItemId}
              onChange={setBottomItemId}
              preview={(id) => character(topItemId, id)}
            />
          </Card>
        </div>

        <div className="col-span-2 space-y-3">
          {submit.error && (
            <p role="alert" className="rounded-xl border-[3px] border-red-700 bg-red-50 p-3 font-bold text-red-800">
              {submit.error}
            </p>
          )}
          <button
            type="submit"
            disabled={submit.pending}
            className="rpg-button w-full bg-mikan-500 text-xl text-white [text-shadow:1px_1px_0_var(--color-ink)] disabled:opacity-60"
          >
            {submit.pending ? 'つくっています…' : 'この姿で冒険をはじめる'}
          </button>
          <p className="text-center text-sm text-ink-soft">見た目や名前は、あとから変えられます。</p>
        </div>
      </form>
    </div>
  )
}
