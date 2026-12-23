import {
  ArrowLeft,
  ArrowRight,
  CircleCheck,
  RotateCcw,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../components/Badge'
import { useStudy } from '../context/StudyContext'
import {
  formatInterval,
  previewNextInterval,
} from '../lib/srs'
import {
  CARD_LABELS,
  CARD_PROMPTS,
  type ReviewGrade,
  type StudyCard,
} from '../types/study'

function CardFace({
  card,
  revealed,
}: {
  card: StudyCard
  revealed: boolean
}) {
  const { word, cardType } = card
  const difference = word.differences[0]

  return (
    <div className="flex min-h-[13.5rem] flex-col justify-between p-5 sm:min-h-[22rem] sm:p-8">
      <div>
        <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-ink-soft">
          {CARD_PROMPTS[cardType]}
        </p>

        {cardType === 'reconocimiento' && (
          <>
            <p className="word-display mt-4 text-4xl text-ink sm:mt-5 sm:text-6xl">
              {word.word}
            </p>
            <p className="mt-3 text-sm text-ink-soft sm:mt-4">
              Piensa en su significado antes de revelar.
            </p>
          </>
        )}

        {cardType === 'produccion' && (
          <p className="mt-4 font-display text-xl leading-snug text-ink sm:mt-5 sm:text-3xl">
            {word.productionPrompt}
          </p>
        )}

        {cardType === 'relaciones' && (
          <>
            <p className="word-display mt-4 text-4xl text-ink sm:mt-5 sm:text-6xl">
              {word.word}
            </p>
            <p className="mt-3 text-base leading-7 text-ink sm:mt-4 sm:text-lg">
              ¿En qué se diferencia de{' '}
              <span className="font-medium text-terracotta">
                {difference.word}
              </span>
              ?
            </p>
          </>
        )}

        {cardType === 'contexto' && (
          <p className="mt-4 font-display text-xl leading-relaxed text-ink sm:mt-5 sm:text-3xl">
            {word.cloze}
          </p>
        )}
      </div>

      {revealed && (
        <div className="mt-5 border-t border-line pt-5 sm:mt-7 sm:pt-6">
          {cardType === 'reconocimiento' && (
            <>
              <p className="font-display text-xl leading-snug text-ink sm:text-2xl">
                {word.definition}
              </p>
              <p className="mt-2 text-sm leading-6 text-ink-soft sm:mt-3">
                {word.simpleExplanation}
              </p>
            </>
          )}

          {cardType === 'produccion' && (
            <>
              <p className="word-display text-3xl text-ink sm:text-4xl">
                {word.word}
              </p>
              <p className="mt-2 text-sm leading-6 text-ink-soft sm:mt-3">
                {word.definition}
              </p>
            </>
          )}

          {cardType === 'relaciones' && (
            <>
              <p className="text-xs font-medium uppercase tracking-[0.16em] text-ink-soft">
                Diferencia con {difference.word}
              </p>
              <p className="mt-2 font-display text-xl leading-snug text-ink sm:text-2xl">
                {difference.difference}
              </p>
            </>
          )}

          {cardType === 'contexto' && (
            <>
              <p className="word-display text-3xl text-ink sm:text-4xl">
                {word.word}
              </p>
              <p className="mt-2 font-display text-lg leading-snug text-ink-soft sm:mt-3 sm:text-xl">
                {word.modelSentence}
              </p>
            </>
          )}
        </div>
      )}
    </div>
  )
}

export function Study() {
  const { startSession, gradeCard, data, masteredCount } = useStudy()
  const [queue, setQueue] = useState<StudyCard[] | null>(null)
  const [index, setIndex] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const startedRef = useRef(false)
  const lastGradedKey = useRef<string | null>(null)

  useEffect(() => {
    if (startedRef.current) {
      return
    }
    startedRef.current = true
    setQueue(startSession())
  }, [startSession])

  const current = queue && index < queue.length ? queue[index] : null
  const progress =
    queue && queue.length > 0
      ? Math.round((index / queue.length) * 100)
      : 0

  const handleGrade = useCallback(
    (grade: ReviewGrade) => {
      if (!current || lastGradedKey.current === current.key) {
        return
      }
      lastGradedKey.current = current.key
      gradeCard(current, grade)
      setRevealed(false)
      setIndex((previous) => previous + 1)
    },
    [current, gradeCard],
  )

  useEffect(() => {
    if (!current) {
      return
    }

    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement
      ) {
        return
      }

      if (!revealed && (event.code === 'Space' || event.key === 'Enter')) {
        event.preventDefault()
        setRevealed(true)
        return
      }

      if (revealed && event.key === '1') {
        event.preventDefault()
        handleGrade('again')
      } else if (revealed && event.key === '2') {
        event.preventDefault()
        handleGrade('good')
      } else if (revealed && event.key === '3') {
        event.preventDefault()
        handleGrade('easy')
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [current, handleGrade, revealed])

  if (queue === null) {
    return (
      <div className="flex min-h-[45vh] items-center justify-center">
        <p className="text-sm text-ink-soft">Preparando la sesión…</p>
      </div>
    )
  }

  if (queue.length === 0) {
    return (
      <div className="mx-auto flex min-h-[50vh] max-w-2xl flex-col items-center justify-center text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full border border-success/20 bg-success/10 text-success">
          <CircleCheck size={30} aria-hidden="true" />
        </div>
        <p className="eyebrow mt-6">Sesión al día</p>
        <h1 className="display-title mt-3 text-4xl text-ink">
          No hay tarjetas pendientes.
        </h1>
        <p className="mt-4 max-w-md text-sm leading-6 text-ink-soft">
          Ya repasaste lo que tocaba. Puedes volver mañana o seguir leyendo
          fichas en la biblioteca.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link
            to="/biblioteca"
            className="rounded-full bg-ink px-5 py-3 text-sm font-medium text-paper transition hover:bg-terracotta-dark"
          >
            Explorar biblioteca
          </Link>
          <Link
            to="/"
            className="rounded-full border border-line bg-card px-5 py-3 text-sm font-medium text-ink transition hover:border-terracotta/40"
          >
            Volver al inicio
          </Link>
        </div>
      </div>
    )
  }

  if (!current) {
    return (
      <div className="mx-auto flex min-h-[50vh] max-w-2xl flex-col items-center justify-center text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full border border-success/20 bg-success/10 text-success">
          <CircleCheck size={30} aria-hidden="true" />
        </div>
        <p className="eyebrow mt-6">Sesión completada</p>
        <h1 className="display-title mt-3 text-4xl text-ink">
          Buen trabajo.
        </h1>
        <p className="mt-4 max-w-md text-sm leading-6 text-ink-soft">
          Repasaste {queue.length} {queue.length === 1 ? 'tarjeta' : 'tarjetas'}.
          Tu racha actual es de {data.streak.current}{' '}
          {data.streak.current === 1 ? 'día' : 'días'} y ya dominas{' '}
          {masteredCount} {masteredCount === 1 ? 'palabra' : 'palabras'}.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link
            to="/"
            className="rounded-full bg-ink px-5 py-3 text-sm font-medium text-paper transition hover:bg-terracotta-dark"
          >
            Volver al inicio
          </Link>
          <Link
            to="/biblioteca"
            className="rounded-full border border-line bg-card px-5 py-3 text-sm font-medium text-ink transition hover:border-terracotta/40"
          >
            Explorar palabras
          </Link>
        </div>
      </div>
    )
  }

  const gradeOptions: Array<{
    grade: ReviewGrade
    label: string
    hint: string
    className: string
    key: string
  }> = [
    {
      grade: 'again',
      label: 'Otra vez',
      hint: formatInterval(previewNextInterval(current.review, 'again')),
      className:
        'border-terracotta/30 bg-card text-terracotta-dark hover:border-terracotta hover:bg-terracotta/5',
      key: '1',
    },
    {
      grade: 'good',
      label: 'Bien',
      hint: formatInterval(previewNextInterval(current.review, 'good')),
      className:
        'border-ink bg-ink text-paper hover:border-terracotta-dark hover:bg-terracotta-dark',
      key: '2',
    },
    {
      grade: 'easy',
      label: 'Fácil',
      hint: formatInterval(previewNextInterval(current.review, 'easy')),
      className:
        'border-success/30 bg-success/5 text-success hover:border-success hover:bg-success/10',
      key: '3',
    },
  ]

  return (
    <div className="mx-auto max-w-3xl space-y-4 sm:space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Estudio</p>
          <h1 className="mt-1.5 font-display text-2xl font-medium tracking-tight text-ink sm:mt-2 sm:text-4xl">
            Sesión de hoy
          </h1>
        </div>
        <Badge tone="neutral">
          {index + 1} / {queue.length}
        </Badge>
      </div>

      <div>
        <div className="h-1.5 overflow-hidden rounded-full bg-line">
          <div
            className="h-full rounded-full bg-terracotta transition-[width] duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="mt-2 flex items-center justify-between text-xs text-ink-soft">
          <span>Tarjeta {index + 1}</span>
          <span>{progress}% de la sesión</span>
        </div>
      </div>

      <div className="paper-card overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-line bg-paper-deep/30 px-5 py-2.5 sm:px-8 sm:py-3">
          <Badge tone="accent">{CARD_LABELS[current.cardType]}</Badge>
          <span className="text-xs text-ink-soft">{current.word.word}</span>
        </div>

        <CardFace card={current} revealed={revealed} />

        {!revealed ? (
          <div className="border-t border-line p-4 sm:p-8">
            <button
              type="button"
              onClick={() => setRevealed(true)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-terracotta px-5 py-3.5 text-sm font-medium text-paper transition hover:bg-terracotta-dark sm:w-auto"
            >
              Mostrar respuesta
              <ArrowRight size={17} aria-hidden="true" />
            </button>
            <p className="mt-3 hidden text-xs text-ink-soft sm:block">
              También puedes pulsar <kbd>espacio</kbd> o <kbd>Enter</kbd>.
            </p>
          </div>
        ) : (
          <div className="border-t border-line p-4 sm:p-8">
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
              {gradeOptions.map((option) => (
                <button
                  key={option.grade}
                  type="button"
                  onClick={() => handleGrade(option.grade)}
                  className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-2.5 text-sm font-medium transition sm:px-3 sm:py-3 ${option.className}`}
                >
                  <span className="flex items-center gap-1.5 whitespace-nowrap sm:gap-2">
                    <span className="hidden text-[10px] opacity-60 sm:inline">
                      {option.key}
                    </span>
                    {option.grade === 'again' && (
                      <RotateCcw
                        size={14}
                        className="hidden sm:block"
                        aria-hidden="true"
                      />
                    )}
                    {option.label}
                  </span>
                  <span className="text-[11px] font-normal opacity-70">
                    {option.hint}
                  </span>
                </button>
              ))}
            </div>
            <p className="mt-2 text-center text-[11px] text-ink-soft sm:mt-3 sm:text-xs">
              ¿Cómo te fue? La respuesta honesta ajusta el próximo repaso.
            </p>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 text-xs text-ink-soft">
        <Link
          to="/"
          className="inline-flex items-center gap-1 transition hover:text-terracotta"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          Salir de la sesión
        </Link>
        <span>El progreso se guarda al calificar.</span>
      </div>
    </div>
  )
}
