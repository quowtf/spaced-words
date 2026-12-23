import { useMemo } from 'react'
import { WordGameCard } from '../components/WordGameCard'
import { useStudy } from '../context/StudyContext'

const PERSPECTIVES = [
  'Origen',
  'Estructura',
  'Sonido',
  'Significado',
  'Intención',
]

export function Cards() {
  const { words } = useStudy()

  const sortedWords = useMemo(
    () =>
      words
        .slice()
        .sort((a, b) => a.word.localeCompare(b.word, 'es')),
    [words],
  )

  return (
    <div className="space-y-8">
      <header className="max-w-3xl">
        <p className="eyebrow">Cartas</p>
        <h1 className="display-title mt-3 text-5xl text-ink sm:text-6xl">
          El mazo
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-ink-soft">
          Cada palabra es una carta. Todas comparten el mismo marco, el mismo
          reverso y el mismo valor: aquí no hay rarezas ni niveles de poder. Lo
          único que cambia es la palabra y la colección a la que pertenece.
        </p>
      </header>

      <div className="flex flex-col gap-3 border-b border-line pb-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-ink-soft">
          {sortedWords.length}{' '}
          {sortedWords.length === 1 ? 'carta' : 'cartas'} en el mazo
        </p>
        <ul className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-soft">
          {PERSPECTIVES.map((perspective) => (
            <li key={perspective} className="flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="h-1 w-1 rotate-45 bg-terracotta/70"
              />
              {perspective}
            </li>
          ))}
        </ul>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
        {sortedWords.map((word) => (
          <WordGameCard key={word.id} word={word} />
        ))}
      </div>
    </div>
  )
}
