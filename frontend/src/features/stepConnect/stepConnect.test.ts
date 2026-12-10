import { afterEach, describe, expect, it, vi } from 'vitest'
import { initialOs, isAndroidDevice } from './stepConnect'

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
const PC = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0'

function asDevice(userAgent: string, maxTouchPoints = 0) {
  vi.stubGlobal('navigator', { userAgent, maxTouchPoints })
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('歩数計連携：はじめに開く説明', () => {
  it('URL の ?os= があれば、それを開く', () => {
    asDevice(IPHONE, 5)
    expect(initialOs('android')).toBe('android')
    asDevice(ANDROID)
    expect(initialOs('iphone')).toBe('iphone')
  })

  it('なければ、使っているスマホ（iPhone は iPhone、Android は Android）', () => {
    asDevice(IPHONE, 5)
    expect(initialOs(null)).toBe('iphone')
    asDevice(ANDROID)
    expect(initialOs(null)).toBe('android')
  })

  it('パソコンは iPhone の説明から（知らない値も同じ）', () => {
    asDevice(PC)
    expect(initialOs(null)).toBe('iphone')
    expect(initialOs('windows')).toBe('iphone')
  })

  it('Android のブラウザを Android と見分ける', () => {
    expect(isAndroidDevice({ userAgent: ANDROID })).toBe(true)
    expect(isAndroidDevice({ userAgent: IPHONE })).toBe(false)
    expect(isAndroidDevice({ userAgent: PC })).toBe(false)
  })
})
