export interface StepBar {
  key: string
  /** 横軸の文字（1 行目・2 行目） */
  label: string
  sublabel?: string
  value: number
  /** 今日・今月 */
  current?: boolean
  /** 目標を達成した */
  reached?: boolean
  /** 読み上げ用の名前（「11/11（水）」など） */
  srLabel: string
}

/**
 * 歩数の棒グラフ（7 日間・30 日間・月別で使う）。読み上げ用に同じ内容の表も持つ。
 * goal：目標の線（1 日の目標。月別では出さない）。labelEvery：横軸の文字を何本おきに出すか
 */
export function StepBarChart({
  title,
  unitNote,
  bars,
  goal,
  formatValue,
  showValues = true,
  labelEvery = 1,
  valueUnit = '歩',
}: {
  title: string
  unitNote: string
  bars: StepBar[]
  goal?: number
  formatValue: (value: number) => string
  showValues?: boolean
  labelEvery?: number
  valueUnit?: string
}) {
  const max = Math.max(goal ?? 0, ...bars.map((b) => b.value), 1)
  const gap = bars.length > 14 ? 'gap-0.5' : 'gap-1.5'

  return (
    <figure>
      <figcaption className="mb-2">
        <span className="font-bold">{title}</span>
        <span className="mt-0.5 block text-sm text-ink-soft">
          {unitNote}
          {goal !== undefined && (
            <>
              ／<span className="font-bold text-leaf-700">緑の点線</span>：目標 {goal.toLocaleString('ja-JP')} 歩
            </>
          )}
        </span>
      </figcaption>

      <div aria-hidden="true">
        {/* 上の余白は、いちばん高い棒の数値の文字の分 */}
        <div className="h-48 border-b-[3px] border-ink pt-5">
          <div className={`relative flex h-full items-end px-1 ${gap}`}>
            {goal !== undefined && (
              <div
                className="pointer-events-none absolute inset-x-0 z-10 border-t-2 border-dashed border-leaf-600"
                style={{ bottom: `${(goal / max) * 100}%` }}
              />
            )}
            {bars.map((bar) => {
              const percent = Math.max(bar.value > 0 ? 2 : 0.5, (bar.value / max) * 100)
              return (
                <div key={bar.key} className="relative flex h-full min-w-0 flex-1 items-end">
                  <div
                    className={`w-full rounded-t-md border-2 border-b-0 border-ink ${
                      bar.reached ? 'bg-leaf-500' : bar.current ? 'bg-mikan-500' : 'bg-mikan-300'
                    }`}
                    style={{ height: `${percent}%` }}
                  />
                  {showValues && (
                    <span className="absolute inset-x-0 text-center font-pixel text-xs whitespace-nowrap" style={{ bottom: `calc(${percent}% + 2px)` }}>
                      {formatValue(bar.value)}
                    </span>
                  )}
                </div>
              )
            })}
          </div>
        </div>
        <div className={`mt-1 flex px-1 ${gap}`}>
          {bars.map((bar, index) => {
            // 最後（今日・今月）は必ず出す。最後に近すぎる目盛りは、重なるので出さない
            const last = index === bars.length - 1
            const show = last || (index % labelEvery === 0 && bars.length - 1 - index >= Math.ceil(labelEvery / 2))
            return (
              <div
                key={bar.key}
                className={`min-w-0 flex-1 text-center text-xs leading-tight whitespace-nowrap ${bar.current ? 'font-bold text-mikan-800' : 'text-ink-soft'}`}
              >
                {show && (
                  <>
                    <div>{bar.label}</div>
                    {bar.sublabel && <div>{bar.sublabel}</div>}
                  </>
                )}
              </div>
            )
          })}
        </div>
      </div>

      <table className="sr-only">
        <caption>{title}</caption>
        <tbody>
          {bars.map((bar) => (
            <tr key={bar.key}>
              <th scope="row">{bar.srLabel}</th>
              <td>
                {bar.value.toLocaleString('ja-JP')} {valueUnit}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
