import { ArrowUpRight } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Word } from '../types/word'

const PERSPECTIVES = ['Origen', 'Estructura', 'Sonido', 'Significado', 'Intención']

function CardFrame() {
  return (
    <>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-2.5 rounded-[1.15rem] border border-line/75"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-2.5 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rotate-45 border border-line bg-card"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-2.5 left-1/2 h-2 w-2 -translate-x-1/2 translate-y-1/2 rotate-45 border border-line bg-card"
      />
    </>
  )
}

export function WordGameCard({ word }: { word: Word }) {
  const [flipped, setFlipped] = useState(false)

  return (
    <article
      className={`game-card relative aspect-[5/7] w-full transition-transform duration-300 hover:-translate-y-1 ${
        flipped ? 'is-flipped' : ''
      }`}
    >
      <div className="game-card-inner relative h-full w-full">
        <div
          inert={flipped}
          className="game-card-face flex flex-col overflow-hidden rounded-[1.5rem] border border-line bg-card shadow-[0_1px_0_rgb(38_35_31/3%),0_24px_48px_-40px_rgb(38_35_31/35%)]"
        >
          <CardFrame />
          <button
            type="button"
            onClick={() => setFlipped(true)}
            aria-pressed={flipped}
            aria-label={`Ver el reverso de la carta ${word.word}`}
            className="absolute inset-0 z-10 cursor-pointer rounded-[1.5rem] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-terracotta"
          />
          <div className="relative flex h-full flex-col items-center px-6 pb-5 pt-7 text-center">
            <p className="line-clamp-1 text-[9px] font-semibold uppercase tracking-[0.2em] text-ink-soft">
              {word.collection}
            </p>
            <span aria-hidden="true" className="mt-3 h-px w-8 bg-line" />

            <div className="flex flex-1 flex-col items-center justify-center gap-2">
              <h2 className="word-display text-balance break-words text-[1.9rem] text-ink">
                {word.word}
              </h2>
              <p className="text-xs italic text-ink-soft">{word.partOfSpeech}</p>
            </div>

            <div
              className="flex items-center gap-2"
              role="img"
              aria-label="Cinco perspectivas: origen, estructura, sonido, significado e intención"
            >
              {PERSPECTIVES.map((perspective) => (
                <span
                  key={perspective}
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rotate-45 border border-terracotta/45"
                />
              ))}
            </div>
          </div>
        </div>

        <div
          inert={!flipped}
          className="game-card-face game-card-back flex flex-col overflow-hidden rounded-[1.5rem] border border-line bg-card shadow-[0_1px_0_rgb(38_35_31/3%),0_24px_48px_-40px_rgb(38_35_31/35%)]"
        >
          <CardFrame />
          <button
            type="button"
            onClick={() => setFlipped(false)}
            aria-pressed={flipped}
            aria-label={`Ver el anverso de la carta ${word.word}`}
            className="absolute inset-0 z-10 cursor-pointer rounded-[1.5rem] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-terracotta"
          />
          <div className="relative flex h-full flex-col px-6 pb-5 pt-7">
            <div className="text-center">
              <p className="word-display text-xl text-ink">{word.word}</p>
              <p className="mt-1 text-[10px] uppercase tracking-[0.16em] text-ink-soft">
                {word.partOfSpeech}
              </p>
            </div>
            <span aria-hidden="true" className="mx-auto my-3 h-px w-8 bg-line" />

            <p className="line-clamp-5 text-[13px] leading-6 text-ink">
              {word.definition}
            </p>

            <span aria-hidden="true" className="my-3 h-px bg-line" />

            <p className="line-clamp-2 font-display text-sm italic leading-6 text-ink-soft">
              «{word.modelSentence}»
            </p>

            <div className="mt-auto flex items-center justify-end gap-3 pt-4">
              <Link
                to={`/palabra/${word.slug}`}
                className="relative z-20 inline-flex items-center gap-1 rounded-full bg-ink px-3 py-1.5 text-[11px] font-medium text-paper transition hover:bg-terracotta-dark"
              >
                Detalles
                <ArrowUpRight size={12} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </article>
  )
}
