import { beforeEach, describe, expect, it } from 'vitest'
import { createEmptyStudyData } from './srs'
import {
  STORAGE_KEY,
  loadStudyData,
  saveStudyData,
} from './storage'

describe('almacenamiento local', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('inicia vacío cuando no hay datos', () => {
    const result = loadStudyData()
    expect(result.warning).toBeNull()
    expect(result.data).toEqual(createEmptyStudyData())
  })

  it('guarda y recupera el progreso', () => {
    const data = createEmptyStudyData()
    data.introducedWordIds = ['quintaesencial']
    expect(saveStudyData(data)).toBeNull()

    const result = loadStudyData()
    expect(result.warning).toBeNull()
    expect(result.data.introducedWordIds).toEqual(['quintaesencial'])
  })

  it('recupera la sesión si el JSON está corrupto', () => {
    window.localStorage.setItem(STORAGE_KEY, '{esto no es json')
    const result = loadStudyData()

    expect(result.warning).not.toBeNull()
    expect(result.data).toEqual(createEmptyStudyData())
  })

  it('rechaza una versión desconocida', () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...createEmptyStudyData(), version: 2 }),
    )
    const result = loadStudyData()

    expect(result.warning).not.toBeNull()
    expect(result.data.version).toBe(1)
  })
})
