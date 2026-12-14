import { Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { WordCard } from '../components/WordCard'
import { useStudy } from '../context/StudyContext'
import { getCollections } from '../lib/words'

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

export function Library() {
  const { words, getProgress } = useStudy()
  const [query, setQuery] = useState('')
  const [collection, setCollection] = useState('Todas')

  const collections = useMemo(() => ['Todas', ...getCollections()], [])
  const filteredWords = useMemo(() => {
    const normalizedQuery = normalize(query.trim())
    return words
      .filter((word) => {
        const matchesCollection =
          collection === 'Todas' || word.collection === collection
        if (!matchesCollection) {
          return false
        }
        if (!normalizedQuery) {
          return true
        }
        const searchable = normalize(
          [
            word.word,
            word.definition,
            word.simpleExplanation,
            word.partOfSpeech,
            word.collection,
            ...word.synonyms,
            ...word.relatedWords,
          ].join(' '),
        )
        return searchable.includes(normalizedQuery)
      })
      .sort((a, b) => a.word.localeCompare(b.word, 'es'))
  }, [collection, query, words])

  return (
    <div className="space-y-8">
      <header className="max-w-3xl">
        <p className="eyebrow">Biblioteca</p>
        <h1 className="display-title mt-3 text-5xl text-ink sm:text-6xl">
          Todas las palabras
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-ink-soft">
          Cada ficha reúne definición, relaciones, morfología, etimología,
          ejemplos, errores frecuentes y fuentes. Busca una palabra o recorre
          una colección.
        </p>
      </header>

      <div className="space-y-4">
        <label className="relative block max-w-xl">
          <span className="sr-only">Buscar palabra</span>
          <Search
            size={18}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-soft"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar palabra, significado o sinónimo…"
            className="w-full rounded-full border border-line bg-card py-3 pl-11 pr-4 text-sm text-ink placeholder:text-ink-soft/70 focus:border-terracotta/50 focus:outline-none"
          />
        </label>

        <div className="flex flex-wrap gap-2" aria-label="Filtrar por colección">
          {collections.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setCollection(item)}
              className={`rounded-full border px-3.5 py-2 text-xs font-medium transition ${
                collection === item
                  ? 'border-terracotta bg-terracotta text-paper'
                  : 'border-line bg-card text-ink-soft hover:border-terracotta/40 hover:text-ink'
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 border-b border-line pb-3">
        <p className="text-sm text-ink-soft">
          {filteredWords.length}{' '}
          {filteredWords.length === 1 ? 'palabra' : 'palabras'}
          {collection !== 'Todas' ? ` en ${collection}` : ''}
        </p>
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            className="text-xs font-medium text-terracotta hover:text-terracotta-dark"
          >
            Limpiar búsqueda
          </button>
        )}
      </div>

      {filteredWords.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredWords.map((word) => (
            <WordCard
              key={word.id}
              word={word}
              progress={getProgress(word.id)}
            />
          ))}
        </div>
      ) : (
        <div className="paper-card flex flex-col items-start gap-4 p-8">
          <div>
            <h2 className="font-display text-2xl text-ink">Sin resultados</h2>
            <p className="mt-2 max-w-md text-sm leading-6 text-ink-soft">
              No hay palabras que coincidan con esa búsqueda y esa colección.
              Prueba con otro término o vuelve a todas las colecciones.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setQuery('')
              setCollection('Todas')
            }}
            className="rounded-full bg-ink px-4 py-2.5 text-sm font-medium text-paper transition hover:bg-terracotta-dark"
          >
            Ver todas las palabras
          </button>
        </div>
      )}
    </div>
  )
}
