import { describe, expect, it } from 'vitest'
import type { AiGuide } from '../../api/aiQuestClient'
import { AI_GUIDE_HISTORY_KEY, AiGuideHistory, MAX_FAVORITE_GUIDES, MAX_RECENT_GUIDES } from './aiGuideHistory'

class MemoryStorage {
  data = new Map<string, string>()
  getItem(key: string) {
    return this.data.get(key) ?? null
  }
  setItem(key: string, value: string) {
    this.data.set(key, value)
  }
  removeItem(key: string) {
    this.data.delete(key)
  }
}

const guide = (spotId: string, intro = `${spotId}の紹介`): AiGuide => ({
  spotId,
  intro,
  sections: [{ heading: 'どんなところ？', body: 'お城です。' }, { heading: '特産品', body: null }],
  sources: [{ label: '公式', url: 'https://example.com' }],
  generatedBy: 'bedrock',
  model: 'jp.amazon.nova-2-lite-v1:0',
  createdAt: '2026-12-10T03:00:00.000Z',
})

describe('AI 観光ガイドの保存', () => {
  it('最近のガイドは新しい順。同じスポットは 1 件（新しい答えで置き換える）', () => {
    const h = new AiGuideHistory(new MemoryStorage())
    h.addRecent(guide('a', '古い'))
    h.addRecent(guide('b'))
    h.addRecent(guide('a', '新しい'))
    expect(h.getSnapshot().recent.map((g) => [g.spotId, g.intro])).toEqual([
      ['a', '新しい'],
      ['b', 'bの紹介'],
    ])
  })

  it(`最近は ${MAX_RECENT_GUIDES} 件まで`, () => {
    const h = new AiGuideHistory(new MemoryStorage())
    for (let i = 0; i < MAX_RECENT_GUIDES + 3; i++) h.addRecent(guide(`s${i}`))
    expect(h.getSnapshot().recent).toHaveLength(MAX_RECENT_GUIDES)
  })

  it('お気に入りは最近から消えても残り、再読み込みしても残る', () => {
    const storage = new MemoryStorage()
    const h = new AiGuideHistory(storage)
    h.addRecent(guide('fav'))
    expect(h.toggleFavorite(guide('fav'))).toBe('added')
    for (let i = 0; i < MAX_RECENT_GUIDES; i++) h.addRecent(guide(`s${i}`))
    const reloaded = new AiGuideHistory(storage)
    expect(reloaded.getSnapshot().recent.some((g) => g.spotId === 'fav')).toBe(false)
    expect(reloaded.find('fav')?.intro).toBe('favの紹介')
    expect(reloaded.toggleFavorite(guide('fav'))).toBe('removed')
  })

  it(`お気に入りは ${MAX_FAVORITE_GUIDES} 件まで（勝手に消さずに full を返す）`, () => {
    const h = new AiGuideHistory(new MemoryStorage())
    for (let i = 0; i < MAX_FAVORITE_GUIDES; i++) h.toggleFavorite(guide(`f${i}`))
    expect(h.toggleFavorite(guide('one-more'))).toBe('full')
    expect(h.getSnapshot().favorites).toHaveLength(MAX_FAVORITE_GUIDES)
  })

  it('もう一度聞いた答えは、お気に入りの中身も新しくする（星はそのまま）', () => {
    const h = new AiGuideHistory(new MemoryStorage())
    h.toggleFavorite(guide('a', '古い'))
    h.addRecent(guide('a', '新しい'))
    expect(h.find('a')?.intro).toBe('新しい')
    expect(h.isFavorite('a')).toBe(true)
  })

  it('壊れた保存データは読み飛ばす', () => {
    const storage = new MemoryStorage()
    storage.setItem(AI_GUIDE_HISTORY_KEY, JSON.stringify({ recent: [{ spotId: 1 }, guide('ok')], favorites: 'x' }))
    expect(new AiGuideHistory(storage).getSnapshot()).toEqual({ recent: [guide('ok')], favorites: [] })
    storage.setItem(AI_GUIDE_HISTORY_KEY, '{broken')
    expect(new AiGuideHistory(storage).getSnapshot()).toEqual({ recent: [], favorites: [] })
  })
})
