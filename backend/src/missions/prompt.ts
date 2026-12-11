// 今週の健康ミッションの指示と、回答の形（ツールの JSON スキーマ）。
// AI に渡すのは、サーバーが決めた目標と歩数の数字だけ（利用者が入力した文章は渡さない。指示の書き換え対策）
import type { AiMissionPrompt } from './types'

/** 指示の内容を変えたら上げる（キャッシュのキーに含める） */
export const MISSION_PROMPT_VERSION = '1'
export const MISSION_TOOL_NAME = 'write_weekly_mission'
export const MISSION_LIMITS = { message: 30, advice: 80 } as const

const KIND_LABELS: Record<AiMissionPrompt['kind'], string> = {
  start: 'まだ歩数の記録がない。まずは歩く習慣をつける週',
  increase: '少しずつ歩数を増やす週（増やすのは平均の 1 割まで）',
  maintain: 'もう十分歩けているので、いまの習慣を続ける週',
}

export const MISSION_SYSTEM_PROMPT = [
  'あなたは、愛媛県で散歩を楽しむ人を応援するウォーキングのコーチです。',
  '必ず次の規則を守ってください。',
  '1. 今週の目標の歩数は、すでにアプリが決めています。目標を変えたり、もっと歩くよう求めたりしない。',
  '2. 数字（歩数・日数・時間・距離・回数など）は書かない。数字は画面に別に表示する。',
  '3. 病気・けが・薬・診断・体重・食事・カロリーについて書かない。医学的な効果を約束しない。',
  '4. 無理をさせない。疲れた日や体調がすぐれない日に休むことを否定しない。',
  '5. 店・施設・イベントなど、特定の場所の名前を出さない。',
  `6. message は${MISSION_LIMITS.message}文字以内のひとこと（今週の合言葉のような、前向きな呼びかけ）。`,
  `7. advice は${MISSION_LIMITS.advice}文字以内で、今週の歩き方のコツを 1 つだけ（やさしい日本語で）。`,
  `8. 回答は必ずツール「${MISSION_TOOL_NAME}」で返す。`,
].join('\n')

export function buildMissionMessage(prompt: AiMissionPrompt): string {
  const info = {
    今週の方針: KIND_LABELS[prompt.kind],
    過去7日間の平均歩数: prompt.average7Days,
    いまの1日の目標: prompt.currentGoal,
    今週の1日の目標: prompt.targetSteps,
  }
  return ['次の状況の人に、今週の健康ミッションのひとことと、歩き方のコツを書いてください。', `状況：${JSON.stringify(info)}`].join('\n')
}

export function missionToolSchema() {
  return {
    type: 'object',
    properties: {
      message: { type: 'string', description: `今週のひとこと（${MISSION_LIMITS.message}文字以内。数字を書かない）` },
      advice: { type: 'string', description: `今週の歩き方のコツを 1 つ（${MISSION_LIMITS.advice}文字以内。数字を書かない）` },
    },
    required: ['message', 'advice'],
  }
}
