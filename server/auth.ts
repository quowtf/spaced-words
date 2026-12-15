import { jwtVerify, SignJWT } from 'jose'

export const SESSION_COOKIE_NAME = 'sw_session'
export const SESSION_MAX_AGE_SECONDS = 2592000
export const SESSION_ISSUER = 'spaced-words'
export const SESSION_AUDIENCE = 'spaced-words-web'
export const SESSION_SUBJECT = 'owner'

const MIN_SECRET_LENGTH = 32

function secretKey(secret: string | undefined): Uint8Array {
  if (!secret || secret.length < MIN_SECRET_LENGTH) {
    throw new Error(
      `AUTH_SECRET debe existir y medir al menos ${MIN_SECRET_LENGTH} caracteres.`,
    )
  }
  return new TextEncoder().encode(secret)
}

export async function signSessionToken(
  secret: string | undefined = process.env.AUTH_SECRET,
  now = new Date(),
): Promise<string> {
  const key = secretKey(secret)
  const issuedAt = Math.floor(now.getTime() / 1000)

  return new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(SESSION_SUBJECT)
    .setIssuer(SESSION_ISSUER)
    .setAudience(SESSION_AUDIENCE)
    .setIssuedAt(issuedAt)
    .setExpirationTime(issuedAt + SESSION_MAX_AGE_SECONDS)
    .sign(key)
}

export async function verifySessionToken(
  token: string,
  secret: string | undefined,
  now = new Date(),
): Promise<boolean> {
  try {
    await jwtVerify(token, secretKey(secret), {
      issuer: SESSION_ISSUER,
      audience: SESSION_AUDIENCE,
      subject: SESSION_SUBJECT,
      currentDate: now,
    })
    return true
  } catch {
    return false
  }
}

export function buildSessionCookie(token: string): string {
  return `${SESSION_COOKIE_NAME}=${token}; Max-Age=${SESSION_MAX_AGE_SECONDS}; Path=/; HttpOnly; Secure; SameSite=Lax`
}

export function buildClearSessionCookie(): string {
  return `${SESSION_COOKIE_NAME}=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax`
}

export function readSessionCookie(
  cookieHeader: string | undefined,
): string | null {
  if (!cookieHeader) {
    return null
  }

  for (const part of cookieHeader.split(';')) {
    const separator = part.indexOf('=')
    if (separator === -1) {
      continue
    }

    const name = part.slice(0, separator).trim()
    if (name === SESSION_COOKIE_NAME) {
      const value = part.slice(separator + 1).trim()
      return value.length > 0 ? value : null
    }
  }

  return null
}

export function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET
  if (!secret || secret.length < MIN_SECRET_LENGTH) {
    throw new Error(
      `AUTH_SECRET debe existir y medir al menos ${MIN_SECRET_LENGTH} caracteres.`,
    )
  }
  return secret
}

export interface RequestWithHeaders {
  headers: {
    cookie?: string | string[]
  }
}

export async function hasValidSession(
  req: RequestWithHeaders,
): Promise<boolean> {
  const header = req.headers.cookie
  const cookieHeader = Array.isArray(header) ? header[0] : header
  const token = readSessionCookie(cookieHeader)
  if (!token) {
    return false
  }

  return verifySessionToken(token, getAuthSecret())
}
