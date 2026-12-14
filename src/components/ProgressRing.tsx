export function ProgressRing({
  value,
  total,
  label = 'palabras',
}: {
  value: number
  total: number
  label?: string
}) {
  const size = 132
  const stroke = 9
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const percentage = total > 0 ? Math.min(value / total, 1) : 0
  const offset = circumference * (1 - percentage)

  return (
    <div
      className="relative inline-flex items-center justify-center"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${value} de ${total} ${label} dominadas`}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--color-line)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--color-terracotta)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset] duration-500"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-4xl leading-none text-ink">
          {value}
        </span>
        <span className="mt-1 text-[10px] font-medium uppercase tracking-[0.16em] text-ink-soft">
          de {total} {label}
        </span>
      </div>
    </div>
  )
}
