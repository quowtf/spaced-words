import { describe, expect, it } from 'vitest'
import { getCollections, words } from './words'

describe('contenido semilla', () => {
  it('contiene doce palabras', () => {
    expect(words).toHaveLength(12)
  })

  it('tiene identificadores y slugs únicos', () => {
    expect(new Set(words.map((word) => word.id)).size).toBe(words.length)
    expect(new Set(words.map((word) => word.slug)).size).toBe(words.length)
  })

  it('mantiene todas las fichas verificadas y completas', () => {
    for (const word of words) {
      expect(word.status, word.word).toBe('verificado')
      expect(word.sources.length, word.word).toBeGreaterThan(0)
      expect(word.examples.length, word.word).toBeGreaterThanOrEqual(2)
      expect(word.differences.length, word.word).toBeGreaterThanOrEqual(1)
      expect(word.commonErrors.length, word.word).toBeGreaterThanOrEqual(1)
      expect(word.morphology.root.length, word.word).toBeGreaterThan(0)
      expect(word.definition.length, word.word).toBeGreaterThan(10)
      expect(word.productionPrompt.length, word.word).toBeGreaterThan(10)
      expect(word.cloze, word.word).toContain('______')
    }
  })

  it('agrupa las palabras en colecciones', () => {
    const collections = getCollections()
    expect(collections.length).toBeGreaterThanOrEqual(3)
    expect(collections).toContain('Esencia y naturaleza')
    expect(collections).toContain('Pensamiento y conocimiento')
  })
})
