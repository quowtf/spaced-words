import { ArrowRight, Clock3, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge } from '../components/Badge'
import { ProgressRing } from '../components/ProgressRing'
import { useStudy } from '../context/StudyContext'
import { NEW_WORDS_PER_DAY } from '../lib/srs'

function todayLabel(): string {
  const label = new Intl.DateTimeFormat('es-MX', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date())
  return label.charAt(0).toUpperCase() + label.slice(1)
}

export function Home() {
  const {
    data,
    words,
    today,
    dueCount,
    newAvailableCount,
    masteredCount,
    cardsToday,
    getProgress,
  } = useStudy()

  const introducedToday = data.dailyNewWords[today]?.length ?? 0
  const newToday = Math.max(
    0,
    Math.min(NEW_WORDS_PER_DAY - introducedToday, newAvailableCount),
  )
  const hasPending = dueCount > 0 || newToday > 0
  const introduced = data.introducedWordIds
    .slice()
    .reverse()
    .map((id) => words.find((word) => word.id === id))
    .filter((word): word is (typeof words)[number] => Boolean(word))
  const recentWords = (introduced.length > 0 ? introduced : words).slice(0, 3)

  return (
    <div className="space-y-8 sm:space-y-12">
      <section className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
        <div>
          <p className="eyebrow">{todayLabel()}</p>
          <h1 className="display-title mt-4 max-w-3xl text-5xl text-ink sm:text-6xl lg:text-7xl">
            Aprende palabras.
            <br />
            <span className="text-terracotta">Entiende el lenguaje.</span>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-ink-soft">
            Una palabra no es solo una definición. Aquí estudias su origen, su
            estructura, su significado y la intención con la que se usa.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              to="/estudiar"
              className="inline-flex items-center gap-2 rounded-full bg-terracotta px-5 py-3 text-sm font-medium text-paper transition hover:bg-terracotta-dark"
            >
              {hasPending ? 'Comenzar sesión' : 'Ver sesión'}
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
            <Link
              to="/biblioteca"
              className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-5 py-3 text-sm font-medium text-ink transition hover:border-terracotta/40"
            >
              Explorar biblioteca
            </Link>
          </div>
        </div>

        <div className="paper-card relative overflow-hidden p-6 sm:p-7">
          <div
            className="absolute -right-10 -top-12 h-40 w-40 rounded-full bg-terracotta/10 blur-2xl"
            aria-hidden="true"
          />
          <div className="relative flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <p className="eyebrow">Tu colección</p>
              <h2 className="mt-2 font-display text-3xl font-medium tracking-tight">
                Palabras dominadas
              </h2>
              <p className="mt-2 max-w-[15rem] text-sm leading-6 text-ink-soft">
                Una palabra se domina cuando sus cuatro tarjetas llegan al
                último repaso.
              </p>
            </div>
            <ProgressRing value={masteredCount} total={words.length} />
          </div>

          <div className="relative mt-6 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-paper-deep/55 p-3">
              <p className="font-display text-2xl leading-none">{dueCount}</p>
              <p className="mt-1 text-[11px] uppercase tracking-[0.12em] text-ink-soft">
                por repasar
              </p>
            </div>
            <div className="rounded-xl bg-paper-deep/55 p-3">
              <p className="font-display text-2xl leading-none">
                {newAvailableCount}
              </p>
              <p className="mt-1 text-[11px] uppercase tracking-[0.12em] text-ink-soft">
                por descubrir
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ['Repasos pendientes', dueCount, 'Tarjetas que ya tocan'],
          ['Palabras nuevas', newAvailableCount, 'Aún sin introducir'],
          ['Tarjetas hoy', cardsToday, 'Revisiones completadas'],
          ['Racha', data.streak.current, data.streak.current === 1 ? 'día' : 'días'],
        ].map(([label, value, note]) => (
          <div key={label} className="paper-card p-5">
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-ink-soft">
              {label}
            </p>
            <p className="mt-3 font-display text-4xl leading-none text-ink">
              {value}
            </p>
            <p className="mt-2 text-xs text-ink-soft">{note}</p>
          </div>
        ))}
      </section>

      <section className="grid gap-6 lg:grid-cols-[1fr_0.85fr]">
        <div className="paper-card p-6 sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="eyebrow">Sesión de hoy</p>
              <h2 className="mt-2 font-display text-3xl font-medium tracking-tight">
                {hasPending ? 'Tu siguiente paso' : 'Todo al día'}
              </h2>
            </div>
            <Badge tone={hasPending ? 'accent' : 'success'}>
              {hasPending ? 'Pendiente' : 'Completado'}
            </Badge>
          </div>

          <p className="mt-4 max-w-xl text-sm leading-6 text-ink-soft">
            {!hasPending
              ? 'No hay tarjetas pendientes por ahora. Puedes volver mañana o recorrer las fichas de la biblioteca.'
              : dueCount > 0 && newToday > 0
                ? `Primero repasas lo que ya estudiaste. Después presentamos hasta ${newToday} ${newToday === 1 ? 'palabra nueva' : 'palabras nuevas'} con sus cuatro tarjetas.`
                : dueCount > 0
                  ? 'Te toca repasar lo que ya estudiaste. Hoy ya presentamos las palabras nuevas del día.'
                  : `Hoy toca presentar ${newToday} ${newToday === 1 ? 'palabra nueva' : 'palabras nuevas'} con sus cuatro tarjetas.`}
          </p>

          {hasPending && (
            <div className="mt-5 space-y-3">
              {dueCount > 0 && (
                <div className="flex items-center gap-3 rounded-xl border border-line bg-paper-deep/30 p-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-card text-sm font-medium text-terracotta">
                    1
                  </span>
                  <div>
                    <p className="text-sm font-medium text-ink">
                      Repaso espaciado
                    </p>
                    <p className="text-xs text-ink-soft">
                      {dueCount}{' '}
                      {dueCount === 1
                        ? 'tarjeta pendiente'
                        : 'tarjetas pendientes'}
                    </p>
                  </div>
                </div>
              )}
              {newToday > 0 && (
                <div className="flex items-center gap-3 rounded-xl border border-line bg-paper-deep/30 p-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-card text-sm font-medium text-terracotta">
                    {dueCount > 0 ? 2 : 1}
                  </span>
                  <div>
                    <p className="text-sm font-medium text-ink">
                      Palabras nuevas
                    </p>
                    <p className="text-xs text-ink-soft">
                      {newToday}{' '}
                      {newToday === 1
                        ? 'palabra disponible'
                        : 'palabras disponibles'}{' '}
                      hoy
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          <Link
            to="/estudiar"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-medium text-paper transition hover:bg-terracotta-dark"
          >
            {hasPending ? 'Abrir sesión' : 'Abrir sesión vacía'}
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>

        <div className="paper-card p-6 sm:p-7">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="eyebrow">Biblioteca</p>
              <h2 className="mt-2 font-display text-3xl font-medium tracking-tight">
                {introduced.length > 0 ? 'Palabras recientes' : 'Para empezar'}
              </h2>
            </div>
            <Link
              to="/biblioteca"
              className="text-xs font-medium text-terracotta hover:text-terracotta-dark"
            >
              Ver todas
            </Link>
          </div>

          <div className="mt-4 divide-y divide-line">
            {recentWords.map((word) => {
              const progress = getProgress(word.id)
              const label =
                progress.status === 'dominada'
                  ? 'Dominada'
                  : progress.status === 'en estudio'
                    ? 'En estudio'
                    : 'Nueva'
              const tone =
                progress.status === 'dominada'
                  ? 'success'
                  : progress.status === 'en estudio'
                    ? 'accent'
                    : 'neutral'

              return (
                <Link
                  key={word.id}
                  to={`/palabra/${word.slug}`}
                  className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                >
                  <div>
                    <p className="font-display text-xl text-ink">{word.word}</p>
                    <p className="text-xs text-ink-soft">{word.partOfSpeech}</p>
                  </div>
                  <Badge tone={tone}>{label}</Badge>
                </Link>
              )
            })}
          </div>
        </div>
      </section>

      <section className="grid gap-6 border-t border-line pt-8 sm:grid-cols-3">
        {[
          {
            icon: Clock3,
            title: 'Repaso espaciado',
            text: 'Las tarjetas vuelven en intervalos de 1, 2, 4, 7, 14 y 30 días.',
          },
          {
            icon: Sparkles,
            title: 'Cuatro miradas',
            text: 'Reconoces, produces, relacionas y usas cada palabra en contexto.',
          },
          {
            icon: ArrowRight,
            title: 'Progreso real',
            text: 'Dominar no es reconocer: es usar la palabra sin detenerte a pensar.',
          },
        ].map((item) => {
          const Icon = item.icon
          return (
            <div key={item.title} className="flex gap-3">
              <Icon
                size={18}
                className="mt-0.5 shrink-0 text-terracotta"
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-medium text-ink">{item.title}</p>
                <p className="mt-1 text-sm leading-6 text-ink-soft">
                  {item.text}
                </p>
              </div>
            </div>
          )
        })}
      </section>

      <section className="border-l-2 border-terracotta/50 pl-5 sm:pl-7">
        <p className="font-display text-2xl italic leading-snug text-ink sm:text-3xl">
          «Aprender palabras te da vocabulario; aprender las relaciones entre
          ellas te da comprensión; aprender cómo se construyen las ideas te da
          dominio del lenguaje.»
        </p>
        <p className="mt-3 text-sm text-ink-soft">
          Una idea de la propuesta original.
        </p>
      </section>
    </div>
  )
}
