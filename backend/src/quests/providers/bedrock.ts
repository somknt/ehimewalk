// Amazon Bedrock の Converse API の呼び出し。
// 認証の方法（transport）は差し替えられる：
// - ローカル開発：API キーによる Bearer 認証（ApiKeyTransport）。https://docs.aws.amazon.com/bedrock/latest/userguide/api-keys-use.html
// - 公開版（Vercel）：OIDC で引き受けた IAM ロールの一時的な認証情報（src/aws/sdkTransport.ts）。長期のキーを置かない
// 共通の約束：
// - 認証情報はログ・エラー・戻り値に含めない
// - 自動の再試行はしない（料金と回数制限を守るため）
// - タイムアウトと maxTokens を必ず付ける
import type { ServerConfig } from '../../config'
import { buildGuideMessage, GUIDE_SYSTEM_PROMPT, GUIDE_TOOL_NAME, guideToolSchema } from '../../guides/prompt'
import type { AiGuidePrompt } from '../../guides/types'
import { buildMissionMessage, MISSION_SYSTEM_PROMPT, MISSION_TOOL_NAME, missionToolSchema } from '../../missions/prompt'
import type { AiMissionPrompt } from '../../missions/types'
import { buildUserMessage, QUEST_TOOL_NAME, questToolSchema, SYSTEM_PROMPT } from '../prompt'
import { extractJson } from '../parseResponse'
import type { AiQuestPrompt, AiUsage } from '../types'
import { ProviderError, type AiQuestProvider } from './types'

export type FetchLike = (input: string, init: RequestInit) => Promise<Response>

/** 健康ミッションの回答の上限（ひとこと 30 文字・コツ 80 文字なので小さくてよい） */
export const MISSION_MAX_TOKENS = 300

/** temperature を指定できるモデルか（2026-11-13 の実接続で確認） */
export function supportsTemperature(modelId: string): boolean {
  return modelId.startsWith('jp.amazon.nova-')
}

export interface ConverseResponse {
  output?: { message?: { content?: { text?: string; toolUse?: { name?: string; input?: unknown } }[] } }
  usage?: { inputTokens?: number; outputTokens?: number }
}

export type ConverseBody =
  | ReturnType<BedrockQuestProvider['requestBody']>
  | ReturnType<BedrockQuestProvider['guideRequestBody']>
  | ReturnType<BedrockQuestProvider['missionRequestBody']>

/**
 * Converse API への送信（認証の方法ごとに実装する）。
 * 失敗は ProviderError（種類だけ）にして投げ、元のエラーの内容（URL・ヘッダー・応答本文）は外に出さない
 */
export interface ConverseTransport {
  /** 認証情報が設定されているか（値は返さない） */
  readonly configured: boolean
  converse(modelId: string, body: ConverseBody, signal: AbortSignal): Promise<ConverseResponse>
}

/** API キー（Bearer 認証）で呼ぶ。ローカル開発用 */
export class ApiKeyTransport implements ConverseTransport {
  private readonly config: ServerConfig
  private readonly fetchImpl: FetchLike

  constructor(config: ServerConfig, fetchImpl: FetchLike = fetch) {
    this.config = config
    this.fetchImpl = fetchImpl
  }

  get configured() {
    return this.config.bedrock.apiKey !== null
  }

  /** Converse API の URL。モデル ID の「:」などはエンコードする */
  endpoint(modelId: string): string {
    return `https://bedrock-runtime.${this.config.bedrock.region}.amazonaws.com/model/${encodeURIComponent(modelId)}/converse`
  }

  async converse(modelId: string, body: ConverseBody, signal: AbortSignal): Promise<ConverseResponse> {
    const apiKey = this.config.bedrock.apiKey
    if (!apiKey) throw new ProviderError('not_configured')
    let response: Response
    try {
      response = await this.fetchImpl(this.endpoint(modelId), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify(body),
        signal,
      })
    } catch {
      // 元のエラーには URL やヘッダーが含まれることがあるため、種類だけを伝える
      throw new ProviderError(signal.aborted ? 'timeout' : 'network')
    }

    if (!response.ok) {
      // 応答の本文（エラーの詳細）は読まずに捨てる
      await response.body?.cancel().catch(() => undefined)
      throw new ProviderError(response.status === 429 ? 'throttled' : 'rejected', response.status)
    }
    try {
      return (await response.json()) as ConverseResponse
    } catch {
      throw new ProviderError(signal.aborted ? 'timeout' : 'bad_response')
    }
  }
}

export class BedrockQuestProvider implements AiQuestProvider {
  readonly name = 'bedrock' as const
  readonly model: string
  private readonly config: ServerConfig
  private readonly transport: ConverseTransport

  constructor(config: ServerConfig, transport: ConverseTransport = new ApiKeyTransport(config)) {
    this.config = config
    this.model = config.bedrock.modelId
    this.transport = transport
  }

  isConfigured(): boolean {
    return this.transport.configured
  }

  /** ツールで答えさせる本文（クエストとガイドで共通の形） */
  private toolBody(system: string, userText: string, maxTokens: number, tool: { name: string; description: string; schema: object }) {
    return {
      system: [{ text: system }],
      messages: [{ role: 'user' as const, content: [{ text: userText }] }],
      inferenceConfig: {
        maxTokens,
        // Claude Haiku 5.5 は temperature を受け付けない（400 ValidationException になる）ため、Nova にだけ付ける
        ...(supportsTemperature(this.model) ? { temperature: 0.2 } : {}),
      },
      toolConfig: {
        tools: [{ toolSpec: { name: tool.name, description: tool.description, inputSchema: { json: tool.schema } } }],
        toolChoice: { tool: { name: tool.name } },
      },
    }
  }

  /** 送信する本文（テストで中身を確かめられるよう分けている） */
  requestBody(prompt: AiQuestPrompt) {
    return this.toolBody(SYSTEM_PROMPT, buildUserMessage(prompt), this.config.limits.maxTokens, {
      name: QUEST_TOOL_NAME,
      description: '散策クエストの提案を返す',
      schema: questToolSchema(prompt.candidates.map((c) => c.spotId)),
    })
  }

  /** AI 観光ガイドの本文 */
  guideRequestBody(prompt: AiGuidePrompt) {
    return this.toolBody(GUIDE_SYSTEM_PROMPT, buildGuideMessage(prompt), this.config.guideLimits.maxTokens, {
      name: GUIDE_TOOL_NAME,
      description: 'スポットのガイドを返す',
      schema: guideToolSchema(),
    })
  }

  /** 今週の健康ミッションの本文（短い文だけなので、maxTokens は小さく） */
  missionRequestBody(prompt: AiMissionPrompt) {
    return this.toolBody(MISSION_SYSTEM_PROMPT, buildMissionMessage(prompt), MISSION_MAX_TOKENS, {
      name: MISSION_TOOL_NAME,
      description: '今週の健康ミッションのひとことと、歩き方のコツを返す',
      schema: missionToolSchema(),
    })
  }

  async generate(prompt: AiQuestPrompt): Promise<{ raw: unknown; usage: AiUsage }> {
    return this.send(this.requestBody(prompt), QUEST_TOOL_NAME)
  }

  async generateMission(prompt: AiMissionPrompt): Promise<{ raw: unknown; usage: AiUsage }> {
    return this.send(this.missionRequestBody(prompt), MISSION_TOOL_NAME)
  }

  async generateGuide(prompt: AiGuidePrompt): Promise<{ raw: unknown; usage: AiUsage }> {
    return this.send(this.guideRequestBody(prompt), GUIDE_TOOL_NAME)
  }

  /** 送って、ツールの入力（検証前）を取り出す */
  private async send(body: ConverseBody, toolName: string): Promise<{ raw: unknown; usage: AiUsage }> {
    if (!this.transport.configured) throw new ProviderError('not_configured')

    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), this.config.limits.timeoutMs)
    let data: ConverseResponse
    try {
      data = await this.transport.converse(this.model, body, controller.signal)
    } catch (error) {
      if (error instanceof ProviderError) throw error
      throw new ProviderError(controller.signal.aborted ? 'timeout' : 'network')
    } finally {
      clearTimeout(timer)
    }

    const usage: AiUsage = {
      inputTokens: data.usage?.inputTokens ?? null,
      outputTokens: data.usage?.outputTokens ?? null,
    }
    const content = data.output?.message?.content ?? []
    const toolUse = content.find((block) => block.toolUse?.name === toolName)?.toolUse
    if (toolUse) return { raw: toolUse.input, usage }

    // ツールを使わずに文章で返したときは、その中の JSON を読む（検証は呼び出し側）
    const text = content
      .map((block) => block.text ?? '')
      .join('\n')
      // Nova は <thinking> タグで考えを出すことがあるため除く
      .replace(/<thinking>[\s\S]*?<\/thinking>/g, '')
    return { raw: extractJson(text), usage }
  }
}
