import { describe, expect, it } from 'vitest'
import { words } from './words'
import {
  addDays,
  createEmptyStudyData,
  createReviewItem,
  formatDueLabel,
  getCardsToday,
  getDueCards,
  getDueCount,
  getMasteredCount,
  getNewAvailableCount,
  getWordProgress,
  gradeCard,
  gradeReview,
  introduceWord,
  isDue,
  prepareSession,
  todayISO,
} from './srs'

describe('fechas', () => {
  it('calcula días sin depender de la zona horaria', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
    expect(todayISO(new Date(2026, 11, 13))).toBe('2026-12-13')
  })

  it('etiqueta vencimientos cercanos', () => {
    expect(formatDueLabel('2026-12-13', '2026-12-13')).toBe('Hoy')
    expect(formatDueLabel('2026-12-14', '2026-12-13')).toBe('Mañana')
  })
})

describe('introducción y sesión', () => {
  it('introduce una palabra con sus cuatro tarjetas', () => {
    const data = introduceWord(createEmptyStudyData(), words[0].id, '2026-12-13')
    const cards = getDueCards(words, data, '2026-12-13')

    expect(data.introducedWordIds).toEqual([words[0].id])
    expect(data.dailyNewWords['2026-12-13']).toEqual([words[0].id])
    expect(cards).toHaveLength(4)
    expect(getDueCount(data, '2026-12-13')).toBe(4)
  })

  it('introduce máximo tres palabras nuevas por día', () => {
    const first = prepareSession(words, createEmptyStudyData(), '2026-12-13')
    expect(first.data.introducedWordIds).toHaveLength(3)
    expect(first.cards).toHaveLength(12)

    const again = prepareSession(words, first.data, '2026-12-13')
    expect(again.data.introducedWordIds).toHaveLength(3)
    expect(again.cards).toHaveLength(12)

    const nextDay = prepareSession(words, first.data, '2026-12-14')
    expect(nextDay.data.introducedWordIds).toHaveLength(6)
    expect(nextDay.cards).toHaveLength(24)
  })

  it('no introduce más palabras si se agotaron', () => {
    let data = createEmptyStudyData()
    for (let day = 0; day < 4; day += 1) {
      const date = addDays('2026-12-13', day)
      data = prepareSession(words, data, date).data
    }

    expect(getNewAvailableCount(words, data)).toBe(0)
    expect(prepareSession(words, data, '2026-12-20').data.introducedWordIds).toHaveLength(12)
  })
})

describe('repaso espaciado', () => {
  const base = createReviewItem('quintaesencial', 'reconocimiento', '2026-12-13')

  it('avanza un paso con Bien', () => {
    const review = gradeReview(base, 'good', '2026-12-13')
    expect(review.step).toBe(1)
    expect(review.dueDate).toBe('2026-12-14')
    expect(review.reviews).toBe(1)
    expect(review.lapses).toBe(0)
  })

  it('avanza dos pasos con Fácil', () => {
    const review = gradeReview(base, 'easy', '2026-12-13')
    expect(review.step).toBe(2)
    expect(review.dueDate).toBe('2026-12-15')
  })

  it('reinicia y cuenta un fallo con Otra vez', () => {
    const advanced = { ...base, step: 4, reviews: 5 }
    const review = gradeReview(advanced, 'again', '2026-12-13')
    expect(review.step).toBe(0)
    expect(review.dueDate).toBe('2026-12-14')
    expect(review.lapses).toBe(1)
    expect(isDue(review, '2026-12-13')).toBe(false)
  })

  it('marca una palabra como dominada con las cuatro tarjetas al máximo', () => {
    let data = introduceWord(createEmptyStudyData(), words[0].id, '2026-12-13')
    const keys = Object.keys(data.reviews)
    for (const key of keys) {
      data = {
        ...data,
        reviews: {
          ...data.reviews,
          [key]: { ...data.reviews[key], step: 6 },
        },
      }
    }

    expect(getWordProgress(data, words[0].id).status).toBe('dominada')
    expect(getMasteredCount(words, data)).toBe(1)
  })
})

describe('racha y actividad', () => {
  it('actualiza la racha una vez por día', () => {
    const data = introduceWord(createEmptyStudyData(), words[0].id, '2026-12-13')
    const card = getDueCards(words, data, '2026-12-13')[0]

    const first = gradeCard(data, card, 'good', '2026-12-13')
    expect(first.streak.current).toBe(1)
    expect(getCardsToday(first, '2026-12-13')).toBe(1)

    const sameDay = gradeCard(first, card, 'good', '2026-12-13')
    expect(sameDay.streak.current).toBe(1)

    const nextDay = gradeCard(sameDay, card, 'good', '2026-12-14')
    expect(nextDay.streak.current).toBe(2)
    expect(nextDay.streak.longest).toBe(2)
  })
})
