import type { VercelRequest, VercelResponse } from '@vercel/node'

export class HttpError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'HttpError'
    this.status = status
  }
}

export function sendJson(
  res: VercelResponse,
  status: number,
  body: unknown,
): void {
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.status(status).json(body)
}

export function sendError(
  res: VercelResponse,
  status: number,
  message: string,
): void {
  sendJson(res, status, { error: message })
}

type BodyRequest = Pick<VercelRequest, 'body'>

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    throw new HttpError(400, 'Solicitud inválida.')
  }
}

export async function readJsonBody(
  req: BodyRequest,
  maxBytes = 512 * 1024,
): Promise<unknown> {
  const body = req.body

  if (body === undefined || body === null) {
    throw new HttpError(400, 'Solicitud inválida.')
  }

  if (typeof body === 'string' || Buffer.isBuffer(body)) {
    const bytes = Buffer.isBuffer(body) ? body : Buffer.from(body, 'utf8')
    if (bytes.length > maxBytes) {
      throw new HttpError(413, 'El progreso es demasiado grande.')
    }
    return parseJson(bytes.toString('utf8'))
  }

  if (typeof body === 'object') {
    let serialized: string
    try {
      serialized = JSON.stringify(body)
    } catch {
      throw new HttpError(400, 'Solicitud inválida.')
    }

    if (Buffer.byteLength(serialized, 'utf8') > maxBytes) {
      throw new HttpError(413, 'El progreso es demasiado grande.')
    }
    return body
  }

  throw new HttpError(400, 'Solicitud inválida.')
}

function headerValue(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) {
    return value[0]
  }
  return value
}

export interface OriginRequest {
  headers: {
    origin?: string | string[]
    host?: string | string[]
    'x-forwarded-host'?: string | string[]
  }
}

export function hasValidOrigin(req: OriginRequest): boolean {
  const origin = headerValue(req.headers.origin)
  if (!origin) {
    return false
  }

  let parsed: URL
  try {
    parsed = new URL(origin)
  } catch {
    return false
  }

  const forwarded = headerValue(req.headers['x-forwarded-host'])
  const host = forwarded ? forwarded.split(',')[0].trim() : headerValue(req.headers.host)
  if (!host) {
    return false
  }

  return parsed.host === host
}
