import type { Word } from './word'

export const CARD_TYPES = [
  'reconocimiento',
  'produccion',
  'relaciones',
  'contexto',
] as const

export type CardType = (typeof CARD_TYPES)[number]

export type ReviewGrade = 'again' | 'good' | 'easy'

export type WordStudyStatus = 'nueva' | 'en estudio' | 'dominada'

export interface ReviewItem {
  wordId: string
  cardType: CardType
  step: number
  dueDate: string
  lastReviewed: string | null
  reviews: number
  lapses: number
}

export interface Streak {
  current: number
  longest: number
  lastStudyDate: string | null
}

export interface StudyData {
  version: 1
  introducedWordIds: string[]
  dailyNewWords: Record<string, string[]>
  reviews: Record<string, ReviewItem>
  streak: Streak
}

export interface StudyCard {
  key: string
  word: Word
  cardType: CardType
  review: ReviewItem
}

export interface WordProgress {
  status: WordStudyStatus
  cards: ReviewItem[]
  masteredCards: number
}

export const CARD_LABELS: Record<CardType, string> = {
  reconocimiento: 'Reconocimiento',
  produccion: 'Producción',
  relaciones: 'Relaciones',
  contexto: 'Contexto',
}

export const CARD_PROMPTS: Record<CardType, string> = {
  reconocimiento: '¿Qué significa?',
  produccion: '¿Qué palabra es?',
  relaciones: '¿En qué se diferencia?',
  contexto: 'Completa la oración',
}
