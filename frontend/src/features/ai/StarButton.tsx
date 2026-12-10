/** お気に入りの星（AI 散策クエスト・AI 観光ガイドで共通） */
export function StarButton({ favorite, onClick, compact = false }: { favorite: boolean; onClick: () => void; compact?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={favorite}
      aria-label={favorite ? 'お気に入りから外す' : 'お気に入りに保存する'}
      className={`flex shrink-0 items-center justify-center gap-1 rounded-xl border-[3px] font-bold ${
        favorite ? 'border-ink bg-yellow-300 text-ink' : 'border-ink/30 bg-white text-ink-soft'
      } ${compact ? 'size-11 text-xl' : 'min-h-11 px-3 text-sm'}`}
    >
      <span aria-hidden="true" className="text-xl leading-none">
        {favorite ? '★' : '☆'}
      </span>
      {!compact && <span>{favorite ? 'お気に入り' : 'お気に入りに保存'}</span>}
    </button>
  )
}
