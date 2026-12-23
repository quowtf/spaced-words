import type { VercelRequest, VercelResponse } from '@vercel/node'
import {
  buildClearSessionCookie,
  buildSessionCookie,
  getAuthSecret,
  hasValidSession,
  signSessionToken,
} from '../auth.js'
import {
  hasValidOrigin,
  HttpError,
  readJsonBody,
  sendError,
  sendJson,
} from '../http.js'
import { verifyPassword } from '../password.js'

const LOGIN_FAILURE_DELAY_MS = 350

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms)
  })
}

function hasPasswordConfigured(): boolean {
  return (
    typeof process.env.APP_PASSWORD === 'string' &&
    process.env.APP_PASSWORD.length > 0
  )
}

function isPasswordBody(value: unknown): value is { password: string } {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    typeof (value as { password?: unknown }).password === 'string'
  )
}

export async function loginHandler(
  req: VercelRequest,
  res: VercelResponse,
): Promise<void> {
  if (req.method !== 'POST') {
    sendError(res, 405, 'Método no permitido.')
    return
  }

  if (!hasValidOrigin(req)) {
    sendError(res, 403, 'Origen no permitido.')
    return
  }

  let secret: string
  try {
    if (!hasPasswordConfigured()) {
      throw new Error('Falta APP_PASSWORD.')
    }
    secret = getAuthSecret()
  } catch {
    sendError(res, 500, 'Error interno.')
    return
  }

  try {
    const body = await readJsonBody(req)
    if (!isPasswordBody(body)) {
      sendError(res, 400, 'Solicitud inválida.')
      return
    }

    if (!verifyPassword(body.password)) {
      await delay(LOGIN_FAILURE_DELAY_MS)
      sendError(res, 401, 'Credenciales incorrectas.')
      return
    }

    const token = await signSessionToken(secret)
    res.setHeader('Set-Cookie', buildSessionCookie(token))
    sendJson(res, 200, { authenticated: true })
  } catch (error) {
    if (error instanceof HttpError) {
      sendError(res, error.status, error.message)
      return
    }
    sendError(res, 500, 'Error interno.')
  }
}

export async function logoutHandler(
  req: VercelRequest,
  res: VercelResponse,
): Promise<void> {
  if (req.method !== 'POST') {
    sendError(res, 405, 'Método no permitido.')
    return
  }

  if (!hasValidOrigin(req)) {
    sendError(res, 403, 'Origen no permitido.')
    return
  }

  res.setHeader('Set-Cookie', buildClearSessionCookie())
  sendJson(res, 200, { authenticated: false })
}

export async function sessionHandler(
  req: VercelRequest,
  res: VercelResponse,
): Promise<void> {
  if (req.method !== 'GET') {
    sendError(res, 405, 'Método no permitido.')
    return
  }

  try {
    getAuthSecret()
    const authenticated = await hasValidSession(req)
    sendJson(res, 200, { authenticated })
  } catch {
    sendError(res, 500, 'Error interno.')
  }
}
