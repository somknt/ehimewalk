import { api, type StepSyncResult } from '../api'
import { toJstDateKey } from '../domain/date'
import type { UserProfile } from '../domain/types'
import { useAsyncData } from './useAsyncData'

export interface HomeData {
  profile: UserProfile
  todaySteps: number
  /** 今日の歩数のうち、開発用のデモ操作で追加した歩数 */
  todayDemoAddedSteps: number
  lastSync: StepSyncResult
}

async function loadHomeData(): Promise<HomeData> {
  // 先に歩数を同期する（付与されたコインはヘッダーの残高に反映される）
  const lastSync = await api.syncSteps()
  const today = toJstDateKey()
  const [profile, records] = await Promise.all([api.getProfile(), api.getStepRecords(today, today)])
  const record = records.find((r) => r.date === today)
  return {
    profile,
    todaySteps: record?.steps ?? 0,
    todayDemoAddedSteps: record?.demoAddedSteps ?? 0,
    lastSync,
  }
}

export function useHomeData() {
  return useAsyncData(loadHomeData)
}
