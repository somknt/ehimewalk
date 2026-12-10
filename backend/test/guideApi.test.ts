import { describe, expect, it } from 'vitest'
import { loadConfig, MAX_USER_DAILY_LIMIT } from '../src/config'
import { createApp } from '../src/app'
import { MemoryQuotaStore, StoreQuotaCounter } from '../src/limits/quota'
import { getSpot } from '../src/shared'
import { NOW, fakeFetch, jsonResponse, makeApp, post, testConfig } from './helpers'

const parse = (res: { body: string }) => JSON.parse(res.body)

function guidePost(body: unknown, identity = 'ip:127.0.0.1') {
  return { ...post(body, identity), path: '/api/ai/guides/generate' }
}
const guideStatus = (identity = 'ip:127.0.0.1') => ({
  method: 'GET',
  path: '/api/ai/guides/quota',
  headers: { origin: 'http://localhost:5173' },
  body: '',
  identity,
})

/** Converse API の応答（ガイドのツールで回答した形） */
function guideToolResponse(input: unknown) {
  return {
    output: { message: { role: 'assistant', content: [{ toolUse: { toolUseId: 't1', name: 'write_spot_guide', input } }] } },
    usage: { inputTokens: 300, outputTokens: 150 },
    stopReason: 'tool_use',
  }
}

const SPOT = 'matsuyama_castle'
const goodGuide = {
  intro: '松山の街を見下ろすお城です。',
  sections: [
    { heading: 'どんなところ？', body: '山の上に建つお城です。' },
    { heading: '歴史', body: '古くからあるお城です。' },
    { heading: '文化・見どころ', body: '石垣が見どころです。' },
    { heading: '特産品', body: '登録情報にない特産品の話' },
  ],
}

describe('AI 観光ガイドの設定', () => {
  it('既定は 1 人 1 日 5 回（クエストの 5 回とは別）、アプリ全体 200 回', () => {
    const config = loadConfig({})
    expect(config.guideLimits.userDailyLimit).toBe(5)
    expect(config.guideLimits.globalDailyLimit).toBe(200)
    expect(config.limits.userDailyLimit).toBe(5)
  })
  it('クエストとガイドの合計は 1 日 10 回を超えない（クエストを増やすと、ガイドは残りに減る）', () => {
    expect(loadConfig({ AI_QUEST_USER_DAILY_LIMIT: '10' }).guideLimits.userDailyLimit).toBe(0)
    expect(loadConfig({ AI_QUEST_USER_DAILY_LIMIT: '7', AI_GUIDE_USER_DAILY_LIMIT: '5' }).guideLimits.userDailyLimit).toBe(3)
    const c = loadConfig({})
    expect(c.limits.userDailyLimit + c.guideLimits.userDailyLimit).toBeLessThanOrEqual(MAX_USER_DAILY_LIMIT)
  })
})

describe('AI 観光ガイド', () => {
  it('登録情報だけを AI に渡し、ガイドを返す（ツール・maxTokens・見出しの制限）', async () => {
    const f = fakeFetch(() => jsonResponse(guideToolResponse(goodGuide)))
    const { handle } = makeApp({ fetch: f.fetch })
    const res = await handle(guidePost({ spotId: SPOT }))
    expect(res.status).toBe(200)
    expect(f.calls).toHaveLength(1)
    const sent = JSON.parse(String(f.calls[0].init.body))
    expect(sent.toolConfig.toolChoice).toEqual({ tool: { name: 'write_spot_guide' } })
    expect(sent.inferenceConfig.maxTokens).toBe(700)
    expect(sent.toolConfig.tools[0].toolSpec.inputSchema.json.properties.sections.items.properties.heading.enum).toEqual([
      'どんなところ？',
      '歴史',
      '文化・見どころ',
      '特産品',
    ])
    // 渡すのは、そのスポットの登録情報（名前・説明）
    const message = sent.messages[0].content[0].text as string
    expect(message).toContain(getSpot(SPOT)!.name)
    expect(message).toContain(getSpot(SPOT)!.description.slice(0, 10))
    const data = parse(res)
    expect(data).toMatchObject({ status: 'ok', cached: false, remainingToday: 4, dailyLimit: 5 })
    expect(data.guide).toMatchObject({ spotId: SPOT, intro: '松山の街を見下ろすお城です。', generatedBy: 'bedrock' })
    expect(data.guide.sources.length).toBeGreaterThan(0)
  })

  it('登録情報が無い見出しは、AI が書いても null にする（推測を出さない）', async () => {
    const spot = getSpot(SPOT)!
    const f = fakeFetch(() => jsonResponse(guideToolResponse(goodGuide)))
    const { handle } = makeApp({ fetch: f.fetch })
    const data = parse(await handle(guidePost({ spotId: SPOT })))
    const body = (heading: string) => data.guide.sections.find((s: { heading: string }) => s.heading === heading)?.body
    if (!spot.guide.specialties) expect(body('特産品')).toBeNull()
    else expect(body('特産品')).toBe('登録情報にない特産品の話')
    // 周辺のスポットは AI に書かせず、登録スポットの名前だけ
    const nearby = body('周辺のスポット')
    if (spot.nearbySpotIds.length > 0) expect(nearby).toContain('（登録スポット）')
  })

  it('同じスポットは、ほかの人が聞いても使い回す（AI を呼ばず、回数も減らさない）', async () => {
    const f = fakeFetch(() => jsonResponse(guideToolResponse(goodGuide)))
    const { handle } = makeApp({ fetch: f.fetch })
    await handle(guidePost({ spotId: SPOT }, 'ip:1.1.1.1'))
    const second = parse(await handle(guidePost({ spotId: SPOT }, 'ip:2.2.2.2')))
    expect(f.calls).toHaveLength(1)
    expect(second).toMatchObject({ cached: true, remainingToday: 5 })
  })

  it('1 日 5 回まで。6 回目は AI を呼ばずに断る', async () => {
    const f = fakeFetch(() => jsonResponse(guideToolResponse(goodGuide)))
    // キャッシュを使わない（毎回 AI を呼ぶ）
    const { handle } = makeApp({ fetch: f.fetch, env: { AI_GUIDE_CACHE_TTL_SECONDS: '0' } })
    for (let i = 0; i < 5; i++) expect((await handle(guidePost({ spotId: SPOT }))).status).toBe(200)
    const sixth = await handle(guidePost({ spotId: SPOT }))
    expect(sixth.status).toBe(429)
    expect(parse(sixth).error).toMatchObject({ code: 'quota_exceeded', remainingToday: 0 })
    expect(f.calls).toHaveLength(5)
  })

  it('ガイドの回数とクエストの回数は別々（ガイドを使い切ってもクエストは 5 回のまま）', async () => {
    const f = fakeFetch(() => jsonResponse(guideToolResponse(goodGuide)))
    const { handle, service, guideService } = makeApp({ fetch: f.fetch, env: { AI_GUIDE_CACHE_TTL_SECONDS: '0' } })
    for (let i = 0; i < 5; i++) await handle(guidePost({ spotId: SPOT }))
    expect((await guideService.status('ip:127.0.0.1')).remainingToday).toBe(0)
    expect((await service.status('ip:127.0.0.1')).remainingToday).toBe(5)
    const status = parse(await handle(guideStatus()))
    expect(status).toMatchObject({ remainingToday: 0, dailyLimit: 5, configured: true })
  })

  it('アプリ全体のガイドの上限は、クエストと別に数える', async () => {
    const f = fakeFetch(() => jsonResponse(guideToolResponse(goodGuide)))
    const app = createApp({
      config: testConfig({ AI_GUIDE_GLOBAL_DAILY_LIMIT: '2', AI_GUIDE_CACHE_TTL_SECONDS: '0' }),
      quotaStore: new MemoryQuotaStore(),
      guideQuotaCounter: new StoreQuotaCounter(new MemoryQuotaStore()),
      fetchImpl: f.fetch,
      now: () => NOW,
    })
    await app.handle(guidePost({ spotId: SPOT }, 'ip:1.1.1.1'))
    await app.handle(guidePost({ spotId: SPOT }, 'ip:2.2.2.2'))
    const third = await app.handle(guidePost({ spotId: SPOT }, 'ip:3.3.3.3'))
    expect(parse(third).error.code).toBe('service_limit')
    // クエストは使える（別に数えている）
    expect((await app.service.status('ip:3.3.3.3')).remainingToday).toBe(5)
  })

  it('登録されていないスポット・おかしな値は断る（AI を呼ばない）', async () => {
    const f = fakeFetch(() => jsonResponse(guideToolResponse(goodGuide)))
    const { handle } = makeApp({ fetch: f.fetch })
    for (const spotId of ['not_a_spot', '../etc', 123, null]) {
      const res = await handle(guidePost({ spotId }))
      expect(res.status).toBe(400)
    }
    expect((await handle(guidePost('{bad json'))).status).toBe(400)
    expect(f.calls).toHaveLength(0)
  })

  it('見出しを勝手に作った回答は採用しない', async () => {
    const f = fakeFetch(() => jsonResponse(guideToolResponse({ intro: 'こんにちは', sections: [{ heading: '営業時間', body: '9時から' }] })))
    const { handle } = makeApp({ fetch: f.fetch })
    const res = await handle(guidePost({ spotId: SPOT }))
    expect(res.status).toBe(502)
    expect(parse(res).error.code).toBe('ai_invalid_response')
  })

  it('Bedrock が断ったときは回数を戻す', async () => {
    const f = fakeFetch(() => new Response('{}', { status: 400 }))
    const { handle, guideService } = makeApp({ fetch: f.fetch })
    const res = await handle(guidePost({ spotId: SPOT }))
    expect(res.status).toBe(502)
    expect((await guideService.status('ip:127.0.0.1')).remainingToday).toBe(5)
  })

  it('API キーが無いときは AI を呼ばず、回数も減らさない', async () => {
    const f = fakeFetch(() => jsonResponse(guideToolResponse(goodGuide)))
    const { handle, guideService } = makeApp({ env: { AWS_BEARER_TOKEN_BEDROCK: '' }, fetch: f.fetch })
    const res = await handle(guidePost({ spotId: SPOT }))
    expect(res.status).toBe(503)
    expect(f.calls).toHaveLength(0)
    expect((await guideService.status('ip:127.0.0.1')).remainingToday).toBe(5)
  })
})
