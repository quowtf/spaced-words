export function TagList({
  items,
  empty = 'Sin dato registrado.',
}: {
  items: string[]
  empty?: string
}) {
  if (items.length === 0) {
    return <p className="text-sm leading-6 text-ink-soft">{empty}</p>
  }

  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item) => (
        <span
          key={item}
          className="rounded-full border border-line bg-paper-deep/45 px-3 py-1.5 text-sm text-ink"
        >
          {item}
        </span>
      ))}
    </div>
  )
}
