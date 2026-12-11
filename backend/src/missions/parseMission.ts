// 今週の健康ミッションの回答の検証。
// - 数字があれば採用しない（目標の歩数はサーバーの規則で決め、画面が別に出す。AI の書いた数字は出さない）
// - 健康の診断や食事などの話題は採用しない
// - 文字数を大きく超える回答は、指示に従っていないとみなして採用しない
import { QuestError } from '../quests/types'
import { MISSION_LIMITS } from './prompt'

const reject = (detail: string) => {
  const error = new QuestError('ai_invalid_response', 'AIの回答を確認できませんでした。もう一度お試しください。')
  Object.defineProperty(error, 'detail', { value: detail })
  return error
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

const DIGITS = /[0-9０-９]/
/** 書かせない話題（指示で禁止しているもの。書いてきたら採用しない） */
const BLOCKED_WORDS = ['病気', '病院', '薬', '診断', '治療', '体重', 'ダイエット', 'カロリー', '食事']

function cleanText(value: unknown, field: string, max: number): string {
  if (typeof value !== 'string') throw reject(`${field} is not a string`)
  // eslint-disable-next-line no-control-regex
  const text = value.replace(/[\u0000-\u001f\u007f]/g, '').trim()
  if (text.length === 0) throw reject(`${field} is empty`)
  if ([...text].length > max * 2) throw reject(`${field} is too long`)
  if (DIGITS.test(text)) throw reject(`${field} has digits`)
  if (BLOCKED_WORDS.some((word) => text.includes(word))) throw reject(`${field} has a blocked topic`)
  return [...text].slice(0, max).join('')
}

export function validateAiMission(raw: unknown): { message: string; advice: string } {
  if (!isObject(raw)) throw reject('not an object')
  return {
    message: cleanText(raw.message, 'message', MISSION_LIMITS.message),
    advice: cleanText(raw.advice, 'advice', MISSION_LIMITS.advice),
  }
}

/** ブラウザから受け取る値の検証（決まった 2 つの整数だけ） */
export function validateMissionRequest(body: unknown): { average7Days: number; currentGoal: number } {
  const invalid = () => new QuestError('invalid_input', 'リクエストの形式が正しくありません。')
  if (!isObject(body)) throw invalid()
  for (const key of Object.keys(body)) if (key !== 'average7Days' && key !== 'currentGoal') throw invalid()
  const { average7Days, currentGoal } = body
  if (!Number.isInteger(average7Days) || (average7Days as number) < 0 || (average7Days as number) > 100_000) throw invalid()
  if (!Number.isInteger(currentGoal) || (currentGoal as number) < 1_000 || (currentGoal as number) > 20_000) throw invalid()
  return { average7Days: average7Days as number, currentGoal: currentGoal as number }
}
