import { beforeEach, describe, expect, it } from 'vitest'
import { createEmptyStudyData } from '../../shared/studySchema'
import { CACHE_KEY, clearCache, loadCache, saveCache } from './cache'
import type { CacheEntry } from './cache'
import { STORAGE_KEY } from './storage'

function validEntry(): CacheEntry {
  return {
    data: createEmptyStudyData(),
    version: 4,
    syncedAt: '2026-12-14T10:00:00.000Z',
  }
}

beforeEach(() => {
  window.localStorage.clear()
})

describe('caché local', () => {
  it('guarda y recupera una entrada válida', () => {
    const entry = validEntry()

    saveCache(entry)

    expect(loadCache()).toEqual(entry)
  })

  it('devuelve null sin datos', () => {
    expect(loadCache()).toBeNull()
  })

  it('devuelve null con JSON inválido', () => {
    window.localStorage.setItem(CACHE_KEY, '{no-json')

    expect(loadCache()).toBeNull()
  })

  it('devuelve null con data inválida', () => {
    window.localStorage.setItem(
      CACHE_KEY,
      JSON.stringify({ ...validEntry(), data: { version: 2 } }),
    )

    expect(loadCache()).toBeNull()
  })

  it('devuelve null con versión 0', () => {
    window.localStorage.setItem(
      CACHE_KEY,
      JSON.stringify({ ...validEntry(), version: 0 }),
    )

    expect(loadCache()).toBeNull()
  })

  it('devuelve null con syncedAt no ISO', () => {
    window.localStorage.setItem(
      CACHE_KEY,
      JSON.stringify({ ...validEntry(), syncedAt: 'ayer' }),
    )

    expect(loadCache()).toBeNull()
  })

  it('clearCache elimina la entrada', () => {
    saveCache(validEntry())

    clearCache()

    expect(window.localStorage.getItem(CACHE_KEY)).toBeNull()
  })

  it('no toca la clave heredada', () => {
    window.localStorage.setItem(STORAGE_KEY, '{"heredado":true}')

    saveCache(validEntry())
    clearCache()

    expect(window.localStorage.getItem(STORAGE_KEY)).toBe('{"heredado":true}')
  })
})
