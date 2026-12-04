import { dailyActivity, type DailyActivity } from '../../domain/health'
import { usePedometer } from '../pedometer/usePedometer'
import { walkTime } from '../pedometer/walkTime'
import { useBodySettings } from './bodySettings'

/** 今日の距離・時間・カロリー（steps：今日の歩数）。センサーが歩数を数えるたび、からだの情報を変えるたびに計算し直す */
export function useTodayActivity(steps: number): DailyActivity {
  // 計測中は歩数が増えるたびに描き直す（測った時間を読み直すため）
  usePedometer()
  const body = useBodySettings()
  return dailyActivity(steps, body, walkTime.day())
}
