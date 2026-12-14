import { CARD_LABELS, CARD_TYPES, type WordProgress } from '../types/study'
import { MAX_STEP } from '../lib/srs'

export function ProgressDots({ progress }: { progress: WordProgress }) {
  return (
    <div
      className="flex items-center gap-1.5"
      aria-label={`${progress.masteredCards} de ${CARD_TYPES.length} tarjetas dominadas`}
    >
      {CARD_TYPES.map((cardType) => {
        const card = progress.cards.find((item) => item.cardType === cardType)
        const state = !card
          ? 'empty'
          : card.step >= MAX_STEP
            ? 'mastered'
            : 'learning'
        const color =
          state === 'mastered'
            ? 'bg-success'
            : state === 'learning'
              ? 'bg-gold'
              : 'bg-line'

        return (
          <span
            key={cardType}
            title={`${CARD_LABELS[cardType]}: ${state === 'mastered' ? 'dominada' : state === 'learning' ? 'en estudio' : 'pendiente'}`}
            className={`h-1.5 w-5 rounded-full ${color}`}
          />
        )
      })}
    </div>
  )
}
