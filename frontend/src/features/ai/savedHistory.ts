// AI の結果（散策クエスト・観光ガイド）を、この端末のブラウザに保存するしくみ（共通）。
// - 最近：新しい順に maxRecent 件。それより古いものは消える
// - お気に入り：星マークで保存したもの。maxFavorites 件まで。外すまで消えない（最近から消えても残る）
// 将来ログインを入れたら、サーバー側の保存に移す。

export interface SavedHistoryState<T> {
  recent: T[]
  favorites: T[]
}

export type ToggleFavoriteResult = 'added' | 'removed' | 'full'

export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export interface SavedHistoryOptions<T> {
  key: string
  maxRecent: number
  maxFavorites: number
  /** 保存データの形を確かめる（壊れたものは読み飛ばす） */
  isValid: (value: unknown) => value is T
  /** 同じものかどうか（同じ id は重ねずに先頭へ移す） */
  idOf: (item: T) => string
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

type Listener = () => void

export class SavedHistory<T> {
  private state: SavedHistoryState<T>
  private readonly storage: StorageLike | null
  private readonly options: SavedHistoryOptions<T>
  private readonly listeners = new Set<Listener>()
  /** 保存に失敗したことがあるか（容量不足など）。画面で知らせる */
  saveFailed = false

  constructor(storage: StorageLike | null, options: SavedHistoryOptions<T>) {
    this.storage = storage
    this.options = options
    this.state = this.load()
  }

  private readList(raw: unknown, max: number): T[] {
    if (!Array.isArray(raw)) return []
    const out: T[] = []
    for (const item of raw) {
      if (this.options.isValid(item) && !out.some((x) => this.options.idOf(x) === this.options.idOf(item))) out.push(item)
      if (out.length >= max) break
    }
    return out
  }

  private load(): SavedHistoryState<T> {
    try {
      const raw = this.storage?.getItem(this.options.key)
      if (!raw) return { recent: [], favorites: [] }
      const data: unknown = JSON.parse(raw)
      if (!isObject(data)) return { recent: [], favorites: [] }
      return {
        recent: this.readList(data.recent, this.options.maxRecent),
        favorites: this.readList(data.favorites, this.options.maxFavorites),
      }
    } catch {
      // 壊れたデータでもアプリは止めない
      return { recent: [], favorites: [] }
    }
  }

  private commit(next: SavedHistoryState<T>) {
    this.state = next
    try {
      this.storage?.setItem(this.options.key, JSON.stringify(next))
      this.saveFailed = false
    } catch {
      // 保存できなくても、開いている間は表示する
      this.saveFailed = true
    }
    this.listeners.forEach((listener) => listener())
  }

  getSnapshot = (): SavedHistoryState<T> => this.state

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  /** 最近の一覧の先頭に入れる。同じもの（同じ id）は重ねずに先頭へ移す */
  addRecent(item: T): void {
    const id = this.options.idOf(item)
    const recent = [item, ...this.state.recent.filter((x) => this.options.idOf(x) !== id)].slice(0, this.options.maxRecent)
    // お気に入りに同じ id があれば、新しい内容に置き換える（星はそのまま）
    const favorites = this.state.favorites.map((x) => (this.options.idOf(x) === id ? item : x))
    this.commit({ recent, favorites })
  }

  isFavorite(id: string): boolean {
    return this.state.favorites.some((x) => this.options.idOf(x) === id)
  }

  /** お気に入りに入れる・外す。上限までたまっているときは、古いものを勝手に消さずに 'full' を返す */
  toggleFavorite(item: T): ToggleFavoriteResult {
    const id = this.options.idOf(item)
    if (this.isFavorite(id)) {
      this.commit({ ...this.state, favorites: this.state.favorites.filter((x) => this.options.idOf(x) !== id) })
      return 'removed'
    }
    if (this.state.favorites.length >= this.options.maxFavorites) return 'full'
    this.commit({ ...this.state, favorites: [item, ...this.state.favorites] })
    return 'added'
  }

  /** 保存したものをすべて消す（マイページの「すべてのデータを削除する」から呼ぶ） */
  clear(): void {
    this.state = { recent: [], favorites: [] }
    try {
      this.storage?.removeItem(this.options.key)
    } catch {
      // 消せなくても続ける
    }
    this.listeners.forEach((listener) => listener())
  }
}

export function browserStorage(): StorageLike | null {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}
