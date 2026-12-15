import {
  createEmptyStudyData,
  studyDataSchema,
} from '../../shared/studySchema'
import type { StudyData } from '../types/study'

export const STORAGE_KEY = 'spaced-words:v1'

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
