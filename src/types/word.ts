export type WordStatus = 'verificado' | 'borrador'

export type WordLevel = 'intermedio' | 'avanzado'

export interface Source {
  title: string
  url: string
  accessed: string
}

export interface Example {
  text: string
  context: string
}

export interface Difference {
  word: string
  difference: string
}

export interface Morphology {
  root: string
  prefixes: string[]
  suffixes: string[]
  note?: string
}

export interface Word {
  id: string
  slug: string
  word: string
  partOfSpeech: string
  collection: string
  level: WordLevel
  definition: string
  simpleExplanation: string
  use: string
  synonyms: string[]
  synonymsNote?: string
  antonyms: string[]
  antonymsNote?: string
  relatedWords: string[]
  lexicalFamily: string[]
  morphology: Morphology
  etymology: string
  literalMeaning: string
  figurativeMeaning: string
  examples: Example[]
  commonErrors: string[]
  differences: Difference[]
  modelSentence: string
  productionPrompt: string
  cloze: string
  sources: Source[]
  status: WordStatus
  editorialNote?: string
}
