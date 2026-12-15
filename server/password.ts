import { createHash, timingSafeEqual } from 'node:crypto'

function sha256(value: string): Buffer {
  return createHash('sha256').update(value, 'utf8').digest()
}

export function verifyPassword(
  candidate: unknown,
  expected: string | undefined = process.env.APP_PASSWORD,
): boolean {
  if (typeof expected !== 'string' || expected.length === 0) {
    return false
  }

  if (typeof candidate !== 'string') {
    return false
  }

  return timingSafeEqual(sha256(candidate), sha256(expected))
}
