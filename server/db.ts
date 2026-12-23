import { neon } from '@neondatabase/serverless'
import { drizzle, type NeonHttpDatabase } from 'drizzle-orm/neon-http'
import * as schema from './schema.js'

let db: NeonHttpDatabase<typeof schema> | null = null

export function getDb(): NeonHttpDatabase<typeof schema> {
  if (db) {
    return db
  }

  const url = process.env.DATABASE_URL
  if (!url) {
    throw new Error(
      'Falta la variable de entorno DATABASE_URL. No se puede conectar con Neon.',
    )
  }

  db = drizzle(neon(url), { schema })
  return db
}
