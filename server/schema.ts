import { integer, jsonb, pgTable, text, timestamp } from 'drizzle-orm/pg-core'
import type { StudyData } from '../src/types/study.js'

export const studyState = pgTable('study_state', {
  id: text('id').primaryKey(),
  data: jsonb('data').$type<StudyData>().notNull(),
  version: integer('version').notNull().default(1),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})
