import { ChoiceGroup } from '../../components/forms'
import type { Appearance, EyeColorId, GenderId, HairColorId, HairStyleId, SkinToneId } from '../../domain/types'
import { EYE_COLORS, GENDERS, HAIR_COLORS, HAIR_STYLES, SKIN_TONES } from './sprites'

const entries = <K extends string, V>(record: Record<K, V>) => Object.entries(record) as [K, V][]

/** 性別・髪型・髪色・肌色・目の色の選択。髪型などは性別で分けず、どれでも選べる。色は名前を出さず、色の丸だけ */
export function AppearanceFields({
  value,
  onChange,
  fields = ['gender', 'hairStyle', 'hairColor', 'skinTone', 'eyeColor'],
  narrow = false,
}: {
  value: Appearance
  onChange: (next: Appearance) => void
  fields?: (keyof Appearance)[]
  /** 置く場所がせまいとき（髪型を 1 列にする） */
  narrow?: boolean
}) {
  const set = <K extends keyof Appearance>(key: K, v: Appearance[K]) => onChange({ ...value, [key]: v })

  return (
    <div className="space-y-5">
      {fields.includes('gender') && (
        <ChoiceGroup<GenderId>
          legend="性別"
          columns={2}
          value={value.gender}
          onChange={(v) => set('gender', v)}
          options={entries(GENDERS).map(([id, gender]) => ({ value: id, label: gender.label }))}
        />
      )}
      {fields.includes('hairStyle') && (
        <ChoiceGroup<HairStyleId>
          legend="髪型"
          columns={narrow ? 1 : 3}
          value={value.hairStyle}
          onChange={(v) => set('hairStyle', v)}
          options={entries(HAIR_STYLES).map(([id, style]) => ({ value: id, label: style.label }))}
        />
      )}
      {fields.includes('hairColor') && (
        <ChoiceGroup<HairColorId>
          legend="髪の色"
          swatchOnly
          value={value.hairColor}
          onChange={(v) => set('hairColor', v)}
          options={entries(HAIR_COLORS).map(([id, color]) => ({ value: id, label: color.label, swatch: color.H }))}
        />
      )}
      {fields.includes('skinTone') && (
        <ChoiceGroup<SkinToneId>
          legend="肌の色"
          swatchOnly
          value={value.skinTone}
          onChange={(v) => set('skinTone', v)}
          options={entries(SKIN_TONES).map(([id, tone]) => ({ value: id, label: tone.label, swatch: tone.S }))}
        />
      )}
      {fields.includes('eyeColor') && (
        <ChoiceGroup<EyeColorId>
          legend="目の色"
          swatchOnly
          value={value.eyeColor}
          onChange={(v) => set('eyeColor', v)}
          options={entries(EYE_COLORS).map(([id, eye]) => ({ value: id, label: eye.label, swatch: eye.E }))}
        />
      )}
    </div>
  )
}
