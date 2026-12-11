import { DEMO_FEATURES_ENABLED } from '../config/demo'
import { supabase } from '../lib/supabase'
import { MockGameApi } from './mockApi'
import { HealthConnectStepProvider, isAndroidApp } from './stepProviders/healthConnectStepProvider'
import { SupabaseGameApi } from './supabaseApi'
import type { GameApi } from './types'

/**
 * VITE_API_MODE で切り替える。
 * - mock（既定）：ブラウザ内のモック。データはこの端末だけ
 * - supabase：Supabase（VITE_SUPABASE_URL と VITE_SUPABASE_ANON_KEY が必要）。設定が足りなければモックに戻す
 */
function createApi(): GameApi {
  const mode = import.meta.env.VITE_API_MODE ?? 'mock'
  if (mode === 'supabase') {
    // Android アプリでは、歩数をヘルスコネクトから読む（許可が無ければ端末のセンサーに戻す）
    if (supabase) return new SupabaseGameApi(supabase, isAndroidApp() ? { provider: new HealthConnectStepProvider() } : {})
    console.warn('Supabase の設定（VITE_SUPABASE_URL・VITE_SUPABASE_ANON_KEY）が無いため、モック API を使用します。')
  } else if (mode !== 'mock') {
    console.warn(`VITE_API_MODE=${mode} は使えないため、モック API を使用します。`)
  }
  // お試し版では、デモ操作を止めると管理者の画面（端末の中の集計）も出なくなる（MockGameApi の enableDemoTools）
  return new MockGameApi({ enableDemoTools: DEMO_FEATURES_ENABLED })
}

export const api: GameApi = createApi()
export * from './types'
