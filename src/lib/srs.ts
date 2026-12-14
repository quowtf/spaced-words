import type { Word } from '../types/word'
import {
  CARD_TYPES,
  type CardType,
  type ReviewGrade,
  type ReviewItem,
  type StudyCard,
  type StudyData,
  type WordProgress,
  type WordStudyStatus,
} from '../types/study'

export const INTERVALS = [1, 2, 4, 7, 14, 30] as const
export const MAX_STEP = INTERVALS.length
export const NEW_WORDS_PER_DAY = 3

export function todayISO(date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function parseDateOnly(dateISO: string): Date {
  const [year, month, day] = dateISO.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function addDays(dateISO: string, days: number): string {
  const date = parseDateOnly(dateISO)
  date.setDate(date.getDate() + days)
  return todayISO(date)
}

export function reviewKey(wordId: string, cardType: CardType): string {
  return `${wordId}:${cardType}`
}

export function createEmptyStudyData(): StudyData {
  return {
    version: 1,
    introducedWordIds: [],
    dailyNewWords: {},
    reviews: {},
    streak: {
      current: 0,
      longest: 0,
      lastStudyDate: null,
    },
  }
}

export function createReviewItem(
  wordId: string,
  cardType: CardType,
  today: string,
): ReviewItem {
  return {
    wordId,
    cardType,
    step: 0,
    dueDate: today,
    lastReviewed: null,
    reviews: 0,
    lapses: 0,
  }
}

export function introduceWord(
  data: StudyData,
  wordId: string,
  today: string,
): StudyData {
  if (data.introducedWordIds.includes(wordId)) {
    return data
  }

  const reviews = { ...data.reviews }
  for (const cardType of CARD_TYPES) {
    reviews[reviewKey(wordId, cardType)] = createReviewItem(
      wordId,
      cardType,
      today,
    )
  }

  return {
    ...data,
    introducedWordIds: [...data.introducedWordIds, wordId],
    dailyNewWords: {
      ...data.dailyNewWords,
      [today]: [...(data.dailyNewWords[today] ?? []), wordId],
    },
    reviews,
  }
}

export function intervalForStep(step: number): number {
  const index = Math.min(Math.max(step - 1, 0), INTERVALS.length - 1)
  return INTERVALS[index]
}

export function gradeReview(
  review: ReviewItem,
  grade: ReviewGrade,
  today: string,
): ReviewItem {
  const nextStep =
    grade === 'again'
      ? 0
      : Math.min(MAX_STEP, review.step + (grade === 'easy' ? 2 : 1))

  return {
    ...review,
    step: nextStep,
    dueDate: addDays(today, intervalForStep(nextStep)),
    lastReviewed: today,
    reviews: review.reviews + 1,
    lapses: review.lapses + (grade === 'again' ? 1 : 0),
  }
}

function updateStreak(data: StudyData, today: string): StudyData['streak'] {
  if (data.streak.lastStudyDate === today) {
    return data.streak
  }

  const continued = data.streak.lastStudyDate === addDays(today, -1)
  const current = continued ? data.streak.current + 1 : 1

  return {
    current,
    longest: Math.max(data.streak.longest, current),
    lastStudyDate: today,
  }
}

export function gradeCard(
  data: StudyData,
  card: StudyCard,
  grade: ReviewGrade,
  today: string,
): StudyData {
  const key = reviewKey(card.word.id, card.cardType)
  const current =
    data.reviews[key] ?? createReviewItem(card.word.id, card.cardType, today)
  const review = gradeReview(current, grade, today)

  return {
    ...data,
    reviews: {
      ...data.reviews,
      [key]: review,
    },
    streak: updateStreak(data, today),
  }
}

export function isDue(review: ReviewItem, today: string): boolean {
  return review.dueDate <= today
}

export function getDueCards(
  words: Word[],
  data: StudyData,
  today: string,
): StudyCard[] {
  const wordById = new Map(words.map((word) => [word.id, word]))
  const wordOrder = new Map(words.map((word, index) => [word.id, index]))
  const cardOrder = new Map(
    CARD_TYPES.map((cardType, index) => [cardType, index]),
  )

  const cards: StudyCard[] = []

  for (const review of Object.values(data.reviews)) {
    if (!isDue(review, today)) {
      continue
    }

    const word = wordById.get(review.wordId)
    if (!word) {
      continue
    }

    cards.push({
      key: reviewKey(word.id, review.cardType),
      word,
      cardType: review.cardType,
      review,
    })
  }

  cards.sort((a, b) => {
    const aPriority = a.review.reviews > 0 ? 0 : 1
    const bPriority = b.review.reviews > 0 ? 0 : 1

    if (aPriority !== bPriority) {
      return aPriority - bPriority
    }

    if (a.review.dueDate !== b.review.dueDate) {
      return a.review.dueDate.localeCompare(b.review.dueDate)
    }

    const aWord = wordOrder.get(a.word.id) ?? 0
    const bWord = wordOrder.get(b.word.id) ?? 0
    if (aWord !== bWord) {
      return aWord - bWord
    }

    return (cardOrder.get(a.cardType) ?? 0) - (cardOrder.get(b.cardType) ?? 0)
  })

  return cards
}

export interface PreparedSession {
  data: StudyData
  cards: StudyCard[]
}

export function prepareSession(
  words: Word[],
  data: StudyData,
  today: string,
  newWordLimit = NEW_WORDS_PER_DAY,
): PreparedSession {
  const introducedToday = data.dailyNewWords[today]?.length ?? 0
  const remaining = Math.max(0, newWordLimit - introducedToday)
  const candidates = words
    .filter((word) => !data.introducedWordIds.includes(word.id))
    .slice(0, remaining)

  let next = data
  for (const word of candidates) {
    next = introduceWord(next, word.id, today)
  }

  return {
    data: next,
    cards: getDueCards(words, next, today),
  }
}

export function getWordProgress(data: StudyData, wordId: string): WordProgress {
  const cards = CARD_TYPES.map(
    (cardType) => data.reviews[reviewKey(wordId, cardType)],
  ).filter((review): review is ReviewItem => Boolean(review))

  const masteredCards = cards.filter(
    (review) => review.step >= MAX_STEP,
  ).length

  let status: WordStudyStatus = 'nueva'
  if (cards.length > 0) {
    status = masteredCards === CARD_TYPES.length ? 'dominada' : 'en estudio'
  }

  return {
    status,
    cards,
    masteredCards,
  }
}

export function getDueCount(data: StudyData, today: string): number {
  return Object.values(data.reviews).filter((review) => isDue(review, today))
    .length
}

export function getNewAvailableCount(words: Word[], data: StudyData): number {
  return words.filter((word) => !data.introducedWordIds.includes(word.id)).length
}

export function getMasteredCount(words: Word[], data: StudyData): number {
  return words.filter(
    (word) => getWordProgress(data, word.id).status === 'dominada',
  ).length
}

export function getCardsToday(data: StudyData, today: string): number {
  return Object.values(data.reviews).filter(
    (review) => review.lastReviewed === today,
  ).length
}

export function previewNextInterval(
  review: ReviewItem,
  grade: ReviewGrade,
): number {
  const nextStep =
    grade === 'again'
      ? 0
      : Math.min(MAX_STEP, review.step + (grade === 'easy' ? 2 : 1))
  return intervalForStep(nextStep)
}

export function formatInterval(days: number): string {
  return days === 1 ? '1 día' : `${days} días`
}

export function formatDueLabel(dueDate: string, today: string): string {
  if (dueDate <= today) {
    return 'Hoy'
  }
  if (dueDate === addDays(today, 1)) {
    return 'Mañana'
  }
  return new Intl.DateTimeFormat('es-MX', {
    day: 'numeric',
    month: 'short',
  }).format(parseDateOnly(dueDate))
}
