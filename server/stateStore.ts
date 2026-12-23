import { and, eq } from 'drizzle-orm'
import type { NeonHttpDatabase } from 'drizzle-orm/neon-http'
import type { StudyData } from '../src/types/study.js'
import { createEmptyStudyData } from '../shared/studySchema.js'
import { getDb } from './db.js'
import { studyState } from './schema.js'

export const OWNER_ID = 'owner'

export interface StudyStateRow {
  data: StudyData
  version: number
  updatedAt: string
}

export interface StateStore {
  getOrCreate(): Promise<StudyStateRow>
  update(data: StudyData, expectedVersion: number): Promise<StudyStateRow | null>
}

type StudyStateDatabase = NeonHttpDatabase<typeof import('./schema')>

interface StudyStateDatabaseRow {
  data: StudyData
  version: number
  updatedAt: Date
}

function toStudyStateRow(row: StudyStateDatabaseRow): StudyStateRow {
  return {
    data: row.data,
    version: row.version,
    updatedAt: row.updatedAt.toISOString(),
  }
}

export function createNeonStateStore(db: StudyStateDatabase): StateStore {
  async function selectOwner(): Promise<StudyStateDatabaseRow | undefined> {
    const rows = await db
      .select()
      .from(studyState)
      .where(eq(studyState.id, OWNER_ID))
      .limit(1)
    return rows[0]
  }

  return {
    async getOrCreate() {
      const existing = await selectOwner()
      if (existing) {
        return toStudyStateRow(existing)
      }

      await db
        .insert(studyState)
        .values({
          id: OWNER_ID,
          data: createEmptyStudyData(),
          version: 1,
        })
        .onConflictDoNothing({ target: studyState.id })

      const created = await selectOwner()
      if (!created) {
        throw new Error('No se pudo crear el estado de estudio.')
      }
      return toStudyStateRow(created)
    },

    async update(data, expectedVersion) {
      const rows = await db
        .update(studyState)
        .set({
          data,
          version: expectedVersion + 1,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(studyState.id, OWNER_ID),
            eq(studyState.version, expectedVersion),
          ),
        )
        .returning()

      const updated = rows[0]
      return updated ? toStudyStateRow(updated) : null
    },
  }
}

export function createMemoryStateStore(seed?: StudyStateRow): StateStore {
  let row: StudyStateRow | null = seed ? structuredClone(seed) : null

  return {
    async getOrCreate() {
      if (!row) {
        row = {
          data: createEmptyStudyData(),
          version: 1,
          updatedAt: new Date().toISOString(),
        }
      }
      return structuredClone(row)
    },

    async update(data, expectedVersion) {
      if (!row || row.version !== expectedVersion) {
        return null
      }

      row = {
        data: structuredClone(data),
        version: expectedVersion + 1,
        updatedAt: new Date().toISOString(),
      }
      return structuredClone(row)
    },
  }
}

let store: StateStore | null = null

export function getStateStore(): StateStore {
  if (!store) {
    store = createNeonStateStore(getDb())
  }
  return store
}
