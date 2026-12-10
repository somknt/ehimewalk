// 引っぱって更新（AppLayout）のときに、いま出ている画面のデータをまとめて読み直すしくみ。
// useAsyncData を使う画面は、自動でここに登録される（画面ごとに何も書かなくてよい）
type Refresher = () => Promise<unknown>

const refreshers = new Set<Refresher>()

/** 読み直す処理を登録する。返した関数を呼ぶと外す（画面を離れたとき） */
export function registerRefresher(refresher: Refresher): () => void {
  refreshers.add(refresher)
  return () => {
    refreshers.delete(refresher)
  }
}

/** 登録されているものを全部読み直す（1 つが失敗しても、ほかは続ける） */
export async function refreshAllScreens(): Promise<void> {
  await Promise.allSettled([...refreshers].map((refresh) => refresh()))
}
