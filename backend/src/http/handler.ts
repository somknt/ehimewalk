// HTTP の処理（ルーティング・入力の受け取り・応答の形）。フレームワークに依存しない形にしておき、
// ローカルでは node:http（src/local/server.ts）、将来は Lambda のハンドラーから同じ関数を呼ぶ。
import type { ServerConfig } from '../config'
import { errorKind, log } from '../log'
import { QuestError } from '../quests/types'
import type { GuideService } from '../guides/service'
import type { MissionService } from '../missions/service'
import type { QuestService } from '../quests/service'
import { validateQuestRequest } from '../quests/validateRequest'

/** 受け付ける本文の大きさの上限（選択肢の値しか送らないため小さくてよい） */
export const MAX_BODY_BYTES = 2048

export interface HttpRequest {
  method: string
  path: string
  headers: Record<string, string | undefined>
  /** 本文（文字列のまま）。大きすぎる場合は呼び出し側で 413 にしている */
  body: string
  /**
   * 利用者の識別子。サーバー側で決める（クライアントが送る値は使わない）。
   * ローカル開発では接続元の IP アドレス、公開版（Vercel）ではサーバーが発行した匿名の ID（Cookie）。
   * ログイン機能ができたら、そのユーザー ID にする
   */
  identity: string
}

export interface HttpResponse {
  status: number
  headers: Record<string, string>
  body: string
}

const SECURITY_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
}

function json(status: number, data: unknown, extra: Record<string, string> = {}): HttpResponse {
  return { status, headers: { ...SECURITY_HEADERS, ...extra }, body: JSON.stringify(data) }
}

function errorBody(status: number, code: string, message: string, remainingToday?: number) {
  return json(status, { error: { code, message, ...(remainingToday !== undefined ? { remainingToday } : {}) } })
}

export function createHandler(deps: { config: ServerConfig; service: QuestService; guideService: GuideService; missionService: MissionService }) {
  const { config, service, guideService, missionService } = deps

  return async function handle(request: HttpRequest): Promise<HttpResponse> {
    const origin = request.headers.origin
    // ほかのサイトからの呼び出し（回数を勝手に使われる）を防ぐ。Origin があるときは許可した配信元だけ
    if (origin && !config.allowedOrigins.includes(origin)) {
      return errorBody(403, 'forbidden_origin', 'このページからは利用できません。')
    }
    const cors: Record<string, string> = origin ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } : {}

    if (request.method === 'OPTIONS') {
      return { status: 204, headers: { ...cors, 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Allow-Headers': 'Content-Type, Authorization' }, body: '' }
    }

    const withCors = (response: HttpResponse): HttpResponse => ({ ...response, headers: { ...response.headers, ...cors } })

    if (request.path === '/api/health' && request.method === 'GET') {
      return withCors(json(200, { ok: true }))
    }

    if (request.path === '/api/ai/quests/quota' && request.method === 'GET') {
      try {
        return withCors(json(200, await service.status(request.identity)))
      } catch (error) {
        log.error('unexpected_error', { kind: errorKind(error), path: request.path })
        return withCors(errorBody(503, 'service_unavailable', 'AIの機能を一時的に利用できません。時間をおいて、もう一度お試しください。'))
      }
    }

    if (request.path === '/api/ai/quests/generate') {
      if (request.method !== 'POST') return withCors(errorBody(405, 'method_not_allowed', 'この操作はできません。'))
      // JSON 以外（フォームの送信など）は受け付けない
      if (!request.headers['content-type']?.toLowerCase().startsWith('application/json')) {
        return withCors(errorBody(415, 'unsupported_media_type', 'リクエストの形式が正しくありません。'))
      }
      let body: unknown
      try {
        body = JSON.parse(request.body)
      } catch {
        return withCors(errorBody(400, 'invalid_input', 'リクエストの形式が正しくありません。'))
      }
      try {
        const conditions = validateQuestRequest(body)
        const result = await service.generate(conditions, request.identity)
        return withCors(json(200, result))
      } catch (error) {
        if (error instanceof QuestError) {
          const remaining = error.remainingToday ?? (await service.status(request.identity).catch(() => undefined))?.remainingToday
          return withCors(errorBody(error.status, error.code, error.message, remaining))
        }
        // 想定外のエラーの詳細は返さない（ログにも種類だけを残す）
        log.error('unexpected_error', { kind: errorKind(error), path: request.path })
        return withCors(errorBody(500, 'server_error', 'サーバーでエラーが起きました。時間をおいて、もう一度お試しください。'))
      }
    }

    // ---- AI 観光ガイド（回数はクエストと別に数える） ----
    if (request.path === '/api/ai/guides/quota' && request.method === 'GET') {
      try {
        return withCors(json(200, await guideService.status(request.identity)))
      } catch (error) {
        log.error('unexpected_error', { kind: errorKind(error), path: request.path })
        return withCors(errorBody(503, 'service_unavailable', 'AIの機能を一時的に利用できません。時間をおいて、もう一度お試しください。'))
      }
    }

    if (request.path === '/api/ai/guides/generate') {
      if (request.method !== 'POST') return withCors(errorBody(405, 'method_not_allowed', 'この操作はできません。'))
      if (!request.headers['content-type']?.toLowerCase().startsWith('application/json')) {
        return withCors(errorBody(415, 'unsupported_media_type', 'リクエストの形式が正しくありません。'))
      }
      let body: unknown
      try {
        body = JSON.parse(request.body)
      } catch {
        return withCors(errorBody(400, 'invalid_input', 'リクエストの形式が正しくありません。'))
      }
      try {
        // 受け取るのはスポットの ID だけ（自由な文章は受け取らない）
        const spotId = typeof body === 'object' && body !== null ? (body as { spotId?: unknown }).spotId : undefined
        return withCors(json(200, await guideService.generate(spotId, request.identity)))
      } catch (error) {
        if (error instanceof QuestError) {
          const remaining = error.remainingToday ?? (await guideService.status(request.identity).catch(() => undefined))?.remainingToday
          return withCors(errorBody(error.status, error.code, error.message, remaining))
        }
        log.error('unexpected_error', { kind: errorKind(error), path: request.path })
        return withCors(errorBody(500, 'server_error', 'サーバーでエラーが起きました。時間をおいて、もう一度お試しください。'))
      }
    }

    // ---- 今週の健康ミッション（回数は AI 散策プランと同じ。残りは /api/ai/quests/quota で見る） ----
    if (request.path === '/api/ai/missions/weekly') {
      if (request.method !== 'POST') return withCors(errorBody(405, 'method_not_allowed', 'この操作はできません。'))
      if (!request.headers['content-type']?.toLowerCase().startsWith('application/json')) {
        return withCors(errorBody(415, 'unsupported_media_type', 'リクエストの形式が正しくありません。'))
      }
      let body: unknown
      try {
        body = JSON.parse(request.body)
      } catch {
        return withCors(errorBody(400, 'invalid_input', 'リクエストの形式が正しくありません。'))
      }
      try {
        // 受け取るのは歩数の数字 2 つだけ（目標はサーバーの規則で決める）
        return withCors(json(200, await missionService.generate(body, request.identity)))
      } catch (error) {
        if (error instanceof QuestError) {
          const remaining = error.remainingToday ?? (await service.status(request.identity).catch(() => undefined))?.remainingToday
          return withCors(errorBody(error.status, error.code, error.message, remaining))
        }
        log.error('unexpected_error', { kind: errorKind(error), path: request.path })
        return withCors(errorBody(500, 'server_error', 'サーバーでエラーが起きました。時間をおいて、もう一度お試しください。'))
      }
    }

    return withCors(errorBody(404, 'not_found', '見つかりません。'))
  }
}
