import { z } from 'zod'
import { CARD_TYPES, type StudyData } from '../src/types/study.js'

const reviewSchema = z.object({
  wordId: z.string().min(1),
  cardType: z.enum(CARD_TYPES),
  step: z.number().int().min(0),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  lastReviewed: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable(),
  reviews: z.number().int().min(0),
  lapses: z.number().int().min(0),
})

export const studyDataSchema = z.object({
  version: z.literal(1),
  introducedWordIds: z.array(z.string()),
  dailyNewWords: z.record(z.string(), z.array(z.string())),
  reviews: z.record(z.string(), reviewSchema),
  streak: z.object({
    current: z.number().int().min(0),
    longest: z.number().int().min(0),
    lastStudyDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .nullable(),
  }),
})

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

export function isStudyDataEmpty(data: StudyData): boolean {
  return (
    data.introducedWordIds.length === 0 &&
    Object.keys(data.reviews).length === 0
  )
}
