import type { VercelRequest, VercelResponse } from '@vercel/node'
import { z } from 'zod'
import { studyDataSchema } from '../../shared/studySchema.js'
import { hasValidSession } from '../auth.js'
import {
  hasValidOrigin,
  HttpError,
  readJsonBody,
  sendError,
  sendJson,
} from '../http.js'
import type { StateStore } from '../stateStore.js'

const MAX_STATE_BODY_BYTES = 512 * 1024

const stateUpdateSchema = z
  .object({
    data: studyDataSchema,
    version: z.number().int().min(1),
  })
  .strict()

export async function handleState(
  req: VercelRequest,
  res: VercelResponse,
  store: StateStore,
): Promise<void> {
  if (req.method !== 'GET' && req.method !== 'PUT') {
    sendError(res, 405, 'Método no permitido.')
    return
  }

  let authenticated: boolean
  try {
    authenticated = await hasValidSession(req)
  } catch {
    sendError(res, 500, 'Error interno.')
    return
  }

  if (!authenticated) {
    sendError(res, 401, 'No autenticado.')
    return
  }

  if (req.method === 'GET') {
    try {
      const row = await store.getOrCreate()
      sendJson(res, 200, {
        data: row.data,
        version: row.version,
        updatedAt: row.updatedAt,
      })
    } catch {
      sendError(res, 500, 'Error interno.')
    }
    return
  }

  if (!hasValidOrigin(req)) {
    sendError(res, 403, 'Origen no permitido.')
    return
  }

  let body: unknown
  try {
    body = await readJsonBody(req, MAX_STATE_BODY_BYTES)
  } catch (error) {
    if (error instanceof HttpError) {
      sendError(res, error.status, error.message)
      return
    }
    sendError(res, 500, 'Error interno.')
    return
  }

  const parsed = stateUpdateSchema.safeParse(body)
  if (!parsed.success) {
    sendError(res, 400, 'Solicitud inválida.')
    return
  }

  try {
    const updated = await store.update(parsed.data.data, parsed.data.version)
    if (!updated) {
      sendError(res, 409, 'Conflicto de versión.')
      return
    }

    sendJson(res, 200, {
      version: updated.version,
      updatedAt: updated.updatedAt,
    })
  } catch {
    sendError(res, 500, 'Error interno.')
  }
}
