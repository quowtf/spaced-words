import {
  ChevronLeft,
  ExternalLink,
  TriangleAlert,
} from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { Badge } from '../components/Badge'
import { ProgressDots } from '../components/ProgressDots'
import { Section } from '../components/Section'
import { TagList } from '../components/TagList'
import { useStudy } from '../context/StudyContext'
import { findWordBySlug } from '../lib/words'
import { CARD_LABELS, CARD_TYPES } from '../types/study'
import {
  MAX_STEP,
  formatDueLabel,
  parseDateOnly,
} from '../lib/srs'
import { NotFound } from './NotFound'

function formatSourceDate(dateISO: string): string {
  return new Intl.DateTimeFormat('es-MX', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(parseDateOnly(dateISO))
}

function cardStepLabel(step: number | undefined): string {
  if (step === undefined) {
    return 'Pendiente'
  }
  if (step >= MAX_STEP) {
    return 'Dominada'
  }
  if (step === 0) {
    return 'Nueva'
  }
  return `Paso ${step} de ${MAX_STEP}`
}

export function WordDetail() {
  const { slug } = useParams()
  const word = findWordBySlug(slug)
  const { getProgress, today } = useStudy()

  if (!word) {
    return <NotFound />
  }

  const progress = getProgress(word.id)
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
    <div className="space-y-8">
      <Link
        to="/biblioteca"
        className="inline-flex items-center gap-1 text-sm text-ink-soft transition hover:text-terracotta"
      >
        <ChevronLeft size={16} aria-hidden="true" />
        Biblioteca
      </Link>

      <header className="max-w-4xl">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="neutral">{word.collection}</Badge>
          <Badge tone={word.status === 'verificado' ? 'success' : 'warning'}>
            {word.status === 'verificado' ? 'Verificado' : 'Borrador'}
          </Badge>
          <span className="text-xs text-ink-soft">Nivel {word.level}</span>
        </div>

        <h1 className="word-display mt-5 text-6xl text-ink sm:text-7xl lg:text-8xl">
          {word.word}
        </h1>
        <p className="mt-2 text-sm text-ink-soft">{word.partOfSpeech}</p>

        <p className="mt-6 max-w-3xl font-display text-2xl leading-snug text-ink sm:text-3xl">
          {word.definition}
        </p>

        <div className="mt-5 rounded-xl border border-terracotta/15 bg-terracotta/5 p-4">
          <p className="eyebrow">En simple</p>
          <p className="mt-1 text-sm leading-6 text-ink">
            {word.simpleExplanation}
          </p>
        </div>

        {word.editorialNote && (
          <div className="mt-4 flex gap-2 rounded-xl border border-warning/20 bg-warning/5 p-4 text-sm leading-6 text-warning">
            <TriangleAlert
              size={17}
              className="mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <p>{word.editorialNote}</p>
          </div>
        )}
      </header>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <article className="min-w-0 space-y-10">
          <Section title="Significado y uso">
            <div className="space-y-4 text-sm leading-7 text-ink">
              <p>{word.use}</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-line bg-paper-deep/30 p-4">
                  <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-ink-soft">
                    Sentido literal
                  </p>
                  <p className="mt-2">{word.literalMeaning}</p>
                </div>
                <div className="rounded-xl border border-line bg-paper-deep/30 p-4">
                  <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-ink-soft">
                    Sentido figurado o extensión
                  </p>
                  <p className="mt-2">{word.figurativeMeaning}</p>
                </div>
              </div>
            </div>
          </Section>

          <Section title="Relaciones">
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-medium text-ink">Sinónimos</h3>
                <div className="mt-2">
                  <TagList
                    items={word.synonyms}
                    empty="No se registra un sinónimo léxico exacto."
                  />
                </div>
                {word.synonymsNote && (
                  <p className="mt-2 text-xs leading-5 text-ink-soft">
                    {word.synonymsNote}
                  </p>
                )}
              </div>

              <div>
                <h3 className="text-sm font-medium text-ink">Antónimos</h3>
                <div className="mt-2">
                  <TagList
                    items={word.antonyms}
                    empty="No se registra un antónimo léxico exacto."
                  />
                </div>
                {word.antonymsNote && (
                  <p className="mt-2 text-xs leading-5 text-ink-soft">
                    {word.antonymsNote}
                  </p>
                )}
              </div>

              <div className="grid gap-6 sm:grid-cols-2">
                <div>
                  <h3 className="text-sm font-medium text-ink">
                    Palabras relacionadas
                  </h3>
                  <div className="mt-2">
                    <TagList items={word.relatedWords} />
                  </div>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-ink">
                    Familia léxica
                  </h3>
                  <div className="mt-2">
                    <TagList items={word.lexicalFamily} />
                  </div>
                </div>
              </div>
            </div>
          </Section>

          <Section title="Forma y origen">
            <div className="paper-card overflow-hidden">
              <dl className="grid sm:grid-cols-3">
                <div className="border-b border-line p-4 sm:border-b-0 sm:border-r">
                  <dt className="text-[11px] font-medium uppercase tracking-[0.16em] text-ink-soft">
                    Raíz
                  </dt>
                  <dd className="mt-2 text-sm font-medium text-ink">
                    {word.morphology.root}
                  </dd>
                </div>
                <div className="border-b border-line p-4 sm:border-b-0 sm:border-r">
                  <dt className="text-[11px] font-medium uppercase tracking-[0.16em] text-ink-soft">
                    Prefijos
                  </dt>
                  <dd className="mt-2 text-sm text-ink">
                    {word.morphology.prefixes.length > 0
                      ? word.morphology.prefixes.join(' · ')
                      : 'Sin prefijos productivos'}
                  </dd>
                </div>
                <div className="p-4">
                  <dt className="text-[11px] font-medium uppercase tracking-[0.16em] text-ink-soft">
                    Sufijos
                  </dt>
                  <dd className="mt-2 text-sm text-ink">
                    {word.morphology.suffixes.length > 0
                      ? word.morphology.suffixes.join(' · ')
                      : 'Sin sufijos productivos'}
                  </dd>
                </div>
              </dl>
              {word.morphology.note && (
                <p className="border-t border-line bg-paper-deep/25 p-4 text-xs leading-5 text-ink-soft">
                  {word.morphology.note}
                </p>
              )}
            </div>

            <div className="rounded-xl border border-line bg-card p-4">
              <h3 className="text-sm font-medium text-ink">Etimología</h3>
              <p className="mt-2 text-sm leading-7 text-ink-soft">
                {word.etymology}
              </p>
            </div>
          </Section>

          <Section title="En contexto">
            <div className="space-y-3">
              {word.examples.map((example) => (
                <figure
                  key={example.text}
                  className="rounded-xl border border-line bg-card p-4"
                >
                  <blockquote className="font-display text-xl leading-snug text-ink">
                    «{example.text}»
                  </blockquote>
                  <figcaption className="mt-2 text-[11px] font-medium uppercase tracking-[0.16em] text-ink-soft">
                    {example.context}
                  </figcaption>
                </figure>
              ))}
            </div>

            <div className="rounded-xl border border-terracotta/15 bg-terracotta/5 p-4">
              <p className="eyebrow">Oración modelo</p>
              <p className="mt-2 font-display text-xl leading-snug text-ink">
                {word.modelSentence}
              </p>
            </div>
          </Section>

          <Section title="Cuidado al usarla">
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <h3 className="text-sm font-medium text-ink">
                  Errores frecuentes
                </h3>
                <ul className="mt-3 space-y-3">
                  {word.commonErrors.map((error) => (
                    <li
                      key={error}
                      className="flex gap-2 text-sm leading-6 text-ink-soft"
                    >
                      <span
                        className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-terracotta"
                        aria-hidden="true"
                      />
                      <span>{error}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-sm font-medium text-ink">
                  Diferencias con palabras parecidas
                </h3>
                <div className="mt-3 space-y-3">
                  {word.differences.map((difference) => (
                    <div
                      key={difference.word}
                      className="rounded-xl border border-line bg-paper-deep/25 p-3"
                    >
                      <p className="text-sm font-medium text-ink">
                        {difference.word}
                      </p>
                      <p className="mt-1 text-sm leading-6 text-ink-soft">
                        {difference.difference}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Section>

          <Section title="Fuentes">
            <div className="space-y-2">
              {word.sources.map((source) => (
                <a
                  key={source.url}
                  href={source.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-start justify-between gap-4 rounded-xl border border-line bg-card p-4 transition hover:border-terracotta/35"
                >
                  <span>
                    <span className="block text-sm font-medium text-ink">
                      {source.title}
                    </span>
                    <span className="mt-1 block text-xs text-ink-soft">
                      Consultado el {formatSourceDate(source.accessed)}
                    </span>
                  </span>
                  <ExternalLink
                    size={16}
                    className="mt-0.5 shrink-0 text-ink-soft"
                    aria-hidden="true"
                  />
                </a>
              ))}
            </div>
            <p className="text-xs leading-5 text-ink-soft">
              Las definiciones se apoyan en las fuentes citadas. Las
              explicaciones, ejemplos y comparaciones son redacción propia.
            </p>
          </Section>
        </article>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="paper-card p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="eyebrow">Tu progreso</p>
                <div className="mt-2">
                  <Badge tone={statusTone}>{statusLabel}</Badge>
                </div>
              </div>
              <ProgressDots progress={progress} />
            </div>

            <div className="mt-5 space-y-2">
              {CARD_TYPES.map((cardType) => {
                const card = progress.cards.find(
                  (item) => item.cardType === cardType,
                )
                return (
                  <div
                    key={cardType}
                    className="flex items-center justify-between gap-3 rounded-lg bg-paper-deep/30 px-3 py-2"
                  >
                    <span className="text-xs text-ink">
                      {CARD_LABELS[cardType]}
                    </span>
                    <span className="text-[11px] text-ink-soft">
                      {cardStepLabel(card?.step)}
                    </span>
                  </div>
                )
              })}
            </div>

            <div className="mt-4 border-t border-line pt-3">
              <p className="text-xs leading-5 text-ink-soft">
                {progress.cards.length > 0
                  ? `Próxima revisión: ${formatDueLabel(
                      progress.cards
                        .map((card) => card.dueDate)
                        .sort()[0] ?? today,
                      today,
                    )}.`
                  : 'Esta palabra todavía no forma parte de tu sesión.'}
              </p>
            </div>

            <Link
              to="/estudiar"
              className="mt-4 inline-flex w-full items-center justify-center rounded-full bg-ink px-4 py-2.5 text-sm font-medium text-paper transition hover:bg-terracotta-dark"
            >
              Ir a estudiar
            </Link>
          </div>
        </aside>
      </div>
    </div>
  )
}
