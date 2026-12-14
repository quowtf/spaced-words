import type { ReactNode } from 'react'

export function Section({
  title,
  children,
  className = '',
}: {
  title: string
  children: ReactNode
  className?: string
}) {
  return (
    <section className={`space-y-4 ${className}`}>
      <div className="flex items-center gap-3">
        <span className="h-px w-6 bg-terracotta/60" />
        <h2 className="font-display text-2xl font-medium tracking-tight text-ink">
          {title}
        </h2>
      </div>
      {children}
    </section>
  )
}
