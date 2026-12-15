import { z } from 'zod'
import { studyDataSchema } from '../../shared/studySchema'
import type { StudyData } from '../types/study'

export const CACHE_KEY = 'spaced-words:v1:cache'

export interface CacheEntry {
  data: StudyData
  version: number
  syncedAt: string
}

const cacheSchema = z.object({
  data: studyDataSchema,
  version: z.number().int().min(1),
  syncedAt: z.iso.datetime(),
})

export function loadCache(): CacheEntry | null {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY)
    if (!raw) {
      return null
    }

    const parsed = cacheSchema.safeParse(JSON.parse(raw))
    if (!parsed.success) {
      return null
    }

    return {
      data: parsed.data.data,
      version: parsed.data.version,
      syncedAt: parsed.data.syncedAt,
    }
  } catch {
    return null
  }
}

export function saveCache(entry: CacheEntry): void {
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(entry))
  } catch {
    // La caché es un respaldo: si no se puede escribir, la app sigue.
  }
}

export function clearCache(): void {
  try {
    window.localStorage.removeItem(CACHE_KEY)
  } catch {
    // Nada que limpiar si el almacenamiento no está disponible.
  }
}
