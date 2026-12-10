// AI 観光ガイドの指示と、回答の形（ツールの JSON スキーマ）。
// 利用者が入力した文章は AI に渡さない（渡すのは、選んだスポットの登録情報だけ）。指示の書き換え対策
import { GUIDE_HEADINGS, type AiGuidePrompt } from './types'

/** 指示の内容を変えたら上げる（キャッシュのキーに含める） */
export const GUIDE_PROMPT_VERSION = '1'
export const GUIDE_TOOL_NAME = 'write_spot_guide'
export const GUIDE_LIMITS = { intro: 80, body: 220 } as const

export const GUIDE_SYSTEM_PROMPT = [
  'あなたは愛媛県の観光スポットを紹介するガイドです。',
  '必ず次の規則を守ってください。',
  '1. 利用者メッセージの「登録情報」に書かれた事実だけを使う。書かれていない歴史・年代・人物・営業時間・料金・イベント・設備・評判・数字を加えない。',
  '2. 登録情報が null の見出しは、body を空の文字列 "" にする（推測で埋めない）。',
  '3. 文章は、旅行者に話しかけるような、やさしい日本語に言い換える。意味を変えたり、大げさにしたりしない。',
  '4. 「入場できる」「食べられる」「体験できる」など、登録情報に書かれていない行動を勧めない。',
  '5. 他の場所・店・施設の名前を出さない（登録情報に書かれているものを除く）。',
  `6. intro は${GUIDE_LIMITS.intro}文字以内、各 body は${GUIDE_LIMITS.body}文字以内。`,
  `7. 回答は必ずツール「${GUIDE_TOOL_NAME}」で返す。`,
].join('\n')

export function buildGuideMessage(prompt: AiGuidePrompt): string {
  const info = {
    スポット名: prompt.name,
    市町: prompt.municipality,
    タグ: prompt.tags,
    ...Object.fromEntries(GUIDE_HEADINGS.map((heading) => [heading, prompt.facts[heading]])),
  }
  return ['次の登録情報だけをもとに、このスポットのガイドを書いてください。', `登録情報：${JSON.stringify(info)}`].join('\n')
}

export function guideToolSchema() {
  return {
    type: 'object',
    properties: {
      intro: { type: 'string', description: `ひとことの紹介（${GUIDE_LIMITS.intro}文字以内）` },
      sections: {
        type: 'array',
        description: '見出しごとの紹介。登録情報が null の見出しは body を空の文字列 "" にする',
        items: {
          type: 'object',
          properties: {
            heading: { type: 'string', enum: [...GUIDE_HEADINGS] },
            body: { type: 'string', description: `紹介文（${GUIDE_LIMITS.body}文字以内。登録情報が無ければ ""）` },
          },
          required: ['heading', 'body'],
        },
      },
    },
    required: ['intro', 'sections'],
  }
}
