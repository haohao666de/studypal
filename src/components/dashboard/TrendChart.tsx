import type { TrendPoint } from '../../data/study/trends'

type Props = {
  points: TrendPoint[]
  height?: number
}

const PADDING_X = 32
const PADDING_TOP = 12
const PADDING_BOTTOM = 24

function TrendChart({ points, height = 220 }: Props) {
  const width = Math.max(320, points.length * 28)
  const innerW = width - PADDING_X * 2
  const innerH = height - PADDING_TOP - PADDING_BOTTOM

  const values = points.map((p) => (p.minutes == null ? 0 : p.minutes))
  const maxValue = Math.max(1, ...values)
  const stepX = points.length > 1 ? innerW / (points.length - 1) : 0

  const positions = points.map((p, i) => {
    const x = PADDING_X + stepX * i
    const v = p.minutes ?? 0
    const y = PADDING_TOP + innerH - (v / maxValue) * innerH
    return { x, y, isMissing: p.minutes == null, point: p }
  })

  const polyPoints = positions.map(({ x, y }) => `${x},${y}`).join(' ')

  const gridLines = [0, 0.25, 0.5, 0.75, 1]
  const xTickIndices =
    points.length <= 8
      ? points.map((_, i) => i)
      : [0, Math.floor(points.length / 4), Math.floor(points.length / 2), Math.floor((points.length * 3) / 4), points.length - 1]

  return (
    <div className="overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width="100%"
        height={height}
        role="img"
        aria-label="学习趋势图"
        className="text-violet-500 dark:text-violet-300"
      >
        {gridLines.map((g) => {
          const y = PADDING_TOP + innerH * g
          return (
            <line
              key={g}
              x1={PADDING_X}
              x2={width - PADDING_X}
              y1={y}
              y2={y}
              className="stroke-slate-200 dark:stroke-slate-700"
              strokeWidth={1}
            />
          )
        })}

        <polyline
          points={polyPoints}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {positions.map(({ x, y, isMissing, point }) => (
          <circle
            key={point.date}
            cx={x}
            cy={y}
            r={isMissing ? 2 : 3.5}
            className={
              isMissing
                ? 'fill-slate-300 dark:fill-slate-600'
                : 'fill-violet-500 dark:fill-violet-300'
            }
          />
        ))}

        {xTickIndices.map((i) => {
          const p = positions[i]
          if (!p) return null
          return (
            <text
              key={p.point.date}
              x={p.x}
              y={height - 6}
              textAnchor="middle"
              className="fill-slate-500 text-[10px] dark:fill-slate-400"
            >
              {p.point.date}
            </text>
          )
        })}
      </svg>
    </div>
  )
}

export default TrendChart
