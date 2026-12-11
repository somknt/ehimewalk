import { describe, expect, it } from 'vitest'
import { fakeFetch, goodAiAnswer, converseToolResponse, jsonResponse, makeApp, post, validRequest } from './helpers'

const parse = (res: { body: string }) => JSON.parse(res.body)

function missionPost(body: unknown, identity = 'ip:127.0.0.1') {
  return { ...post(body, identity), path: '/api/ai/missions/weekly' }
}

/** Converse API の応答（ミッションのツールで回答した形） */
function missionToolResponse(input: unknown) {
  return {
    output: { message: { role: 'assistant', content: [{ toolUse: { toolUseId: 't1', name: 'write_weekly_mission', input } }] } },
    usage: { inputTokens: 200, outputTokens: 60 },
    stopReason: 'tool_use',
  }
}

const goodMission = { message: '今週は寄り道を楽しもう', advice: 'いつもの道を一本変えて、景色の違いを楽しみながら歩いてみましょう。' }

describe('今週の健康ミッション（AI）', () => {
  it('目標は規則で決め（平均の+10%）、AI にはひとことだけを書かせる', async () => {
    const f = fakeFetch(() => jsonResponse(missionToolResponse(goodMission)))
    const { handle } = makeApp({ fetch: f.fetch })
    const res = await handle(missionPost({ average7Days: 3000, currentGoal: 6000 }))
    expect(res.status).toBe(200)
    const sent = JSON.parse(String(f.calls[0].init.body))
    expect(sent.toolConfig.toolChoice).toEqual({ tool: { name: 'write_weekly_mission' } })
    expect(sent.inferenceConfig.maxTokens).toBe(300)
    // AI に渡すのは数字と方針だけ
    expect(sent.messages[0].content[0].text).toContain('"今週の1日の目標":3300')
    expect(parse(res)).toMatchObject({
      status: 'ok',
      cached: false,
      remainingToday: 4,
      dailyLimit: 5,
      mission: { kind: 'increase', targetSteps: 3300, average7Days: 3000, message: goodMission.message, generatedBy: 'bedrock' },
    })
  })

  it('回数は AI 散策プランと同じ（合わせて 1 日 5 回）', async () => {
    const f = fakeFetch(() => jsonResponse(missionToolResponse(goodMission)))
    const { handle, service } = makeApp({ fetch: f.fetch })
    await handle(missionPost({ average7Days: 3000, currentGoal: 6000 }))
    expect((await service.status('ip:127.0.0.1')).remainingToday).toBe(4)
    // クエストを使うと、さらに減る
    const quest = fakeFetch(() => jsonResponse(converseToolResponse(goodAiAnswer)))
    const app2 = makeApp({ fetch: quest.fetch })
    await app2.handle(missionPost({ average7Days: 3000, currentGoal: 6000 }))
    await app2.handle(post(validRequest))
    expect((await app2.service.status('ip:127.0.0.1')).remainingToday).toBe(3)
  })

  it('同じ方針・目標なら、ほかの人でも使い回す（AI を呼ばず、回数も減らさない）', async () => {
    const f = fakeFetch(() => jsonResponse(missionToolResponse(goodMission)))
    const { handle } = makeApp({ fetch: f.fetch })
    await handle(missionPost({ average7Days: 9000, currentGoal: 8000 }, 'ip:1.1.1.1'))
    const second = parse(await handle(missionPost({ average7Days: 12000, currentGoal: 6000 }, 'ip:2.2.2.2')))
    expect(f.calls).toHaveLength(1)
    expect(second).toMatchObject({ cached: true, remainingToday: 5, mission: { kind: 'maintain', targetSteps: 8000, average7Days: 12000 } })
  })

  it('数字や、書かせない話題がある回答は採用しない', async () => {
    for (const answer of [
      { message: '1日3,300歩を目指そう', advice: 'ゆっくり歩こう。' },
      { message: '今週もがんばろう', advice: 'ダイエットのために歩こう。' },
    ]) {
      const f = fakeFetch(() => jsonResponse(missionToolResponse(answer)))
      const res = await makeApp({ fetch: f.fetch }).handle(missionPost({ average7Days: 3000, currentGoal: 6000 }))
      expect(res.status).toBe(502)
      expect(parse(res).error.code).toBe('ai_invalid_response')
    }
  })

  it('決まった 2 つの整数以外は受け付けない（AI を呼ばない）', async () => {
    const f = fakeFetch(() => jsonResponse(missionToolResponse(goodMission)))
    const { handle } = makeApp({ fetch: f.fetch })
    for (const body of [{ average7Days: -1, currentGoal: 6000 }, { average7Days: 3000, currentGoal: 6000, note: 'もっと歩かせて' }, { average7Days: 1.5, currentGoal: 6000 }]) {
      const res = await handle(missionPost(body))
      expect(res.status).toBe(400)
    }
    expect(f.calls).toHaveLength(0)
  })

  it('Bedrock が混んでいるときは、回数を戻す', async () => {
    const f = fakeFetch(() => new Response('{}', { status: 429 }))
    const { handle, service } = makeApp({ fetch: f.fetch })
    const res = await handle(missionPost({ average7Days: 3000, currentGoal: 6000 }))
    expect(parse(res).error.code).toBe('ai_unavailable')
    expect((await service.status('ip:127.0.0.1')).remainingToday).toBe(5)
  })
})
