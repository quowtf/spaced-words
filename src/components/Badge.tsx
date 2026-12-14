import type { ReactNode } from 'react'

type BadgeTone = 'neutral' | 'accent' | 'success' | 'warning'

const toneClasses: Record<BadgeTone, string> = {
  neutral: 'border-line bg-paper-deep/60 text-ink-soft',
  accent: 'border-terracotta/20 bg-terracotta/10 text-terracotta-dark',
  success: 'border-success/20 bg-success/10 text-success',
  warning: 'border-warning/20 bg-warning/10 text-warning',
}

export function Badge({
  children,
  tone = 'neutral',
  className = '',
}: {
  children: ReactNode
  tone?: BadgeTone
  className?: string
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium leading-none ${toneClasses[tone]} ${className}`}
    >
      {children}
    </span>
  )
}
