import { z } from 'zod'
import rawWords from '../data/words.json'
import type { Word } from '../types/word'

const sourceSchema = z.object({
  title: z.string().min(1),
  url: z.url(),
  accessed: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
})

const exampleSchema = z.object({
  text: z.string().min(1),
  context: z.string().min(1),
})

const differenceSchema = z.object({
  word: z.string().min(1),
  difference: z.string().min(1),
})

const morphologySchema = z.object({
  root: z.string().min(1),
  prefixes: z.array(z.string()),
  suffixes: z.array(z.string()),
  note: z.string().optional(),
})

const wordSchema = z.object({
  id: z.string().min(1),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  word: z.string().min(1),
  partOfSpeech: z.string().min(1),
  collection: z.string().min(1),
  level: z.enum(['intermedio', 'avanzado']),
  definition: z.string().min(1),
  simpleExplanation: z.string().min(1),
  use: z.string().min(1),
  synonyms: z.array(z.string()),
  synonymsNote: z.string().optional(),
  antonyms: z.array(z.string()),
  antonymsNote: z.string().optional(),
  relatedWords: z.array(z.string()),
  lexicalFamily: z.array(z.string()),
  morphology: morphologySchema,
  etymology: z.string().min(1),
  literalMeaning: z.string().min(1),
  figurativeMeaning: z.string().min(1),
  examples: z.array(exampleSchema).min(2),
  commonErrors: z.array(z.string()).min(1),
  differences: z.array(differenceSchema).min(1),
  modelSentence: z.string().min(1),
  productionPrompt: z.string().min(1),
  cloze: z.string().min(1),
  sources: z.array(sourceSchema).min(1),
  status: z.enum(['verificado', 'borrador']),
  editorialNote: z.string().optional(),
})

const wordsSchema = z.array(wordSchema).min(1)

const parsedWords = wordsSchema.parse(rawWords) as Word[]

const seenIds = new Set<string>()
const seenSlugs = new Set<string>()

for (const word of parsedWords) {
  if (seenIds.has(word.id)) {
    throw new Error(`Id de palabra duplicado: ${word.id}`)
  }
  if (seenSlugs.has(word.slug)) {
    throw new Error(`Slug de palabra duplicado: ${word.slug}`)
  }
  seenIds.add(word.id)
  seenSlugs.add(word.slug)
}

export const words: Word[] = parsedWords

export function findWordBySlug(slug: string | undefined): Word | undefined {
  return words.find((word) => word.slug === slug)
}

export function findWordById(id: string): Word | undefined {
  return words.find((word) => word.id === id)
}

export function getCollections(): string[] {
  return [...new Set(words.map((word) => word.collection))].sort((a, b) =>
    a.localeCompare(b, 'es'),
  )
}
