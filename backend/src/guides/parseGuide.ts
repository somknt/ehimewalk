// AI 観光ガイドの回答の検証。
// - 見出しは決まった 4 つだけ。各見出しは 1 回まで
// - 登録情報が無い見出しは、AI が何を書いても null にする（推測を画面に出さない）
// - 文字数を大きく超える回答は、指示に従っていないとみなして採用しない
import { QuestError } from '../quests/types'
import { GUIDE_LIMITS } from './prompt'
import { GUIDE_HEADINGS, type AiGuidePrompt, type GuideHeading } from './types'

const reject = (detail: string) => {
  const error = new QuestError('ai_invalid_response', 'AIの回答を確認できませんでした。もう一度お試しください。')
  Object.defineProperty(error, 'detail', { value: detail })
  return error
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

function cleanText(value: unknown, field: string, max: number): string {
  if (typeof value !== 'string') throw reject(`${field} is not a string`)
  // eslint-disable-next-line no-control-regex
  const text = value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim()
  if (text.length === 0) throw reject(`${field} is empty`)
  if ([...text].length > max * 2) throw reject(`${field} is too long`)
  return [...text].slice(0, max).join('')
}

export interface GuideDraft {
  intro: string
  bodies: Record<GuideHeading, string | null>
}

export function validateAiGuide(raw: unknown, prompt: AiGuidePrompt): GuideDraft {
  if (!isObject(raw)) throw reject('not an object')
  const intro = cleanText(raw.intro, 'intro', GUIDE_LIMITS.intro)
  if (!Array.isArray(raw.sections)) throw reject('sections is not an array')
  const bodies = Object.fromEntries(GUIDE_HEADINGS.map((h) => [h, null])) as Record<GuideHeading, string | null>
  const seen = new Set<string>()
  for (const section of raw.sections) {
    if (!isObject(section) || typeof section.heading !== 'string') throw reject('invalid section')
    const heading = section.heading as GuideHeading
    if (!GUIDE_HEADINGS.includes(heading)) throw reject('unknown heading')
    if (seen.has(heading)) continue
    seen.add(heading)
    // 登録情報が無い見出しは書かせない（AI が書いても捨てる）
    if (prompt.facts[heading] === null || section.body === null || section.body === undefined) continue
    if (typeof section.body === 'string' && section.body.trim() === '') continue
    bodies[heading] = cleanText(section.body, `body(${heading})`, GUIDE_LIMITS.body)
  }
  // 登録情報があるのに AI が書かなかった見出しは、登録情報をそのまま出す（空にしない）
  for (const heading of GUIDE_HEADINGS) {
    if (bodies[heading] === null && prompt.facts[heading] !== null) bodies[heading] = prompt.facts[heading]
  }
  return { intro, bodies }
}
