// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  createEmptyStudyData,
  isStudyDataEmpty,
  studyDataSchema,
} from './studySchema'

describe('studyDataSchema', () => {
  it('acepta datos vacíos creados por el helper', () => {
    const parsed = studyDataSchema.safeParse(createEmptyStudyData())
    expect(parsed.success).toBe(true)
  })

  it('rechaza una versión distinta de 1', () => {
    const parsed = studyDataSchema.safeParse({
      ...createEmptyStudyData(),
      version: 2,
    })
    expect(parsed.success).toBe(false)
  })

  it('rechaza una revisión con fecha inválida', () => {
    const data = createEmptyStudyData()
    const parsed = studyDataSchema.safeParse({
      ...data,
      reviews: {
        'palabra:reconocimiento': {
          wordId: 'palabra',
          cardType: 'reconocimiento',
          step: 0,
          dueDate: 'mañana',
          lastReviewed: null,
          reviews: 0,
          lapses: 0,
        },
      },
    })
    expect(parsed.success).toBe(false)
  })
})

describe('isStudyDataEmpty', () => {
  it('es verdadero con el estado vacío', () => {
    expect(isStudyDataEmpty(createEmptyStudyData())).toBe(true)
  })

  it('es falso si hay palabras introducidas', () => {
    expect(
      isStudyDataEmpty({
        ...createEmptyStudyData(),
        introducedWordIds: ['palabra'],
      }),
    ).toBe(false)
  })

  it('es falso si hay revisiones', () => {
    const data = createEmptyStudyData()
    expect(
      isStudyDataEmpty({
        ...data,
        reviews: {
          'palabra:contexto': {
            wordId: 'palabra',
            cardType: 'contexto',
            step: 0,
            dueDate: '2026-01-01',
            lastReviewed: null,
            reviews: 0,
            lapses: 0,
          },
        },
      }),
    ).toBe(false)
  })
})
