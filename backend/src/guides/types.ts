// AI 観光ガイドの型。

/** 見出し（決まった 4 つだけ。AI は新しい見出しを作れない） */
export const GUIDE_HEADINGS = ['どんなところ？', '歴史', '文化・見どころ', '特産品'] as const
export type GuideHeading = (typeof GUIDE_HEADINGS)[number]

/** AI に渡すスポットの登録情報（この中の事実だけで書かせる） */
export interface AiGuidePrompt {
  name: string
  municipality: string
  tags: string[]
  /** 見出しごとの登録情報。無い見出しは null（AI にも「書かない」と伝え、サーバーでも null にする） */
  facts: Record<GuideHeading, string | null>
}

/** 画面に返すガイド */
export interface GeneratedGuide {
  spotId: string
  /** ひとことの紹介（登録情報から） */
  intro: string
  sections: { heading: string; body: string | null }[]
  sources: { label: string; url: string }[]
  generatedBy: 'mock' | 'bedrock'
  model: string | null
  createdAt: string
}

export interface GuideResult {
  status: 'ok'
  guide: GeneratedGuide
  /** 同じスポットの、少し前の回答を使い回した（回数は減らない） */
  cached: boolean
  remainingToday: number
  dailyLimit: number
}
