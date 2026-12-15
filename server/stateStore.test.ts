// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createEmptyStudyData } from '../shared/studySchema'
import type { StudyData } from '../src/types/study'
import { createMemoryStateStore } from './stateStore'

function sampleData(wordId: string): StudyData {
  return {
    ...createEmptyStudyData(),
    introducedWordIds: [wordId],
  }
}

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('createMemoryStateStore', () => {
  it('getOrCreate crea una fila vacía con versión 1', async () => {
    const store = createMemoryStateStore()
    const row = await store.getOrCreate()

    expect(row.version).toBe(1)
    expect(row.data).toEqual(createEmptyStudyData())
    expect(Number.isNaN(Date.parse(row.updatedAt))).toBe(false)
  })

  it('getOrCreate es idempotente', async () => {
    const store = createMemoryStateStore()
    const first = await store.getOrCreate()
    const second = await store.getOrCreate()

    expect(second).toEqual(first)
  })

  it('update con la versión correcta guarda los datos y sube la versión', async () => {
    const store = createMemoryStateStore()
    await store.getOrCreate()
    const data = sampleData('idiosincrasia')

    const updated = await store.update(data, 1)

    expect(updated).not.toBeNull()
    expect(updated?.data).toEqual(data)
    expect(updated?.version).toBe(2)
    expect(Number.isNaN(Date.parse(updated?.updatedAt ?? ''))).toBe(false)
  })

  it('update con una versión vieja devuelve null sin modificar la fila', async () => {
    const store = createMemoryStateStore()
    await store.getOrCreate()

    const rejected = await store.update(sampleData('inherente'), 2)

    expect(rejected).toBeNull()
    const current = await store.getOrCreate()
    expect(current.version).toBe(1)
    expect(current.data).toEqual(createEmptyStudyData())
  })

  it('dos actualizaciones correctas consecutivas avanzan a 2 y 3', async () => {
    const store = createMemoryStateStore()
    await store.getOrCreate()

    const first = await store.update(sampleData('a'), 1)
    const second = await store.update(sampleData('b'), 2)

    expect(first?.version).toBe(2)
    expect(second?.version).toBe(3)
    expect(second?.data.introducedWordIds).toEqual(['b'])
  })

  it('no depende de DATABASE_URL', async () => {
    vi.stubEnv('DATABASE_URL', '')
    const store = createMemoryStateStore()

    const row = await store.getOrCreate()

    expect(row.version).toBe(1)
  })
})
