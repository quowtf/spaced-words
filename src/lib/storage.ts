import { z } from 'zod'
import { CARD_TYPES, type StudyData } from '../types/study'
import { createEmptyStudyData } from './srs'

export const STORAGE_KEY = 'spaced-words:v1'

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

const studyDataSchema = z.object({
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

export interface LoadStudyDataResult {
  data: StudyData
  warning: string | null
}

export function loadStudyData(): LoadStudyDataResult {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      return { data: createEmptyStudyData(), warning: null }
    }

    const parsed = studyDataSchema.safeParse(JSON.parse(raw))
    if (!parsed.success) {
      return {
        data: createEmptyStudyData(),
        warning:
          'El progreso guardado no tenía el formato esperado. La sesión empezó de cero.',
      }
    }

    return { data: parsed.data, warning: null }
  } catch {
    return {
      data: createEmptyStudyData(),
      warning:
        'No se pudo leer el progreso local. La sesión empezó de cero.',
    }
  }
}

export function saveStudyData(data: StudyData): string | null {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    return null
  } catch {
    return 'No se pudo guardar el progreso en este navegador.'
  }
}
