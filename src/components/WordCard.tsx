import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Word } from '../types/word'
import type { WordProgress } from '../types/study'
import { Badge } from './Badge'
import { ProgressDots } from './ProgressDots'

export function WordCard({
  word,
  progress,
}: {
  word: Word
  progress: WordProgress
}) {
  const statusLabel =
    progress.status === 'dominada'
      ? 'Dominada'
      : progress.status === 'en estudio'
        ? 'En estudio'
        : 'Nueva'
  const statusTone =
    progress.status === 'dominada'
      ? 'success'
      : progress.status === 'en estudio'
        ? 'accent'
        : 'neutral'

  return (
    <Link
      to={`/palabra/${word.slug}`}
      className="paper-card group flex h-full flex-col p-5 transition duration-200 hover:-translate-y-0.5 hover:border-terracotta/35"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="word-display text-3xl text-ink">{word.word}</h3>
          <p className="mt-1 text-xs text-ink-soft">{word.partOfSpeech}</p>
        </div>
        <ArrowUpRight
          size={18}
          className="mt-1 shrink-0 text-ink-soft transition group-hover:text-terracotta"
          aria-hidden="true"
        />
      </div>

      <p className="mt-4 line-clamp-3 text-sm leading-6 text-ink-soft">
        {word.definition}
      </p>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-5">
        <Badge tone={statusTone}>{statusLabel}</Badge>
        <ProgressDots progress={progress} />
      </div>
    </Link>
  )
}
