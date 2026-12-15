// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { verifyPassword } from './password'

const ORIGINAL_PASSWORD = process.env.APP_PASSWORD

beforeEach(() => {
  delete process.env.APP_PASSWORD
})

afterEach(() => {
  if (ORIGINAL_PASSWORD === undefined) {
    delete process.env.APP_PASSWORD
  } else {
    process.env.APP_PASSWORD = ORIGINAL_PASSWORD
  }
})

describe('verifyPassword', () => {
  const expected = 'una contraseña larga y secreta'

  it('acepta la contraseña correcta', () => {
    expect(verifyPassword(expected, expected)).toBe(true)
  })

  it('rechaza una contraseña incorrecta', () => {
    expect(verifyPassword('otra cosa', expected)).toBe(false)
  })

  it('rechaza candidatos que no son texto', () => {
    expect(verifyPassword('', expected)).toBe(false)
    expect(verifyPassword(undefined, expected)).toBe(false)
    expect(verifyPassword(12345678, expected)).toBe(false)
    expect(verifyPassword({ password: expected }, expected)).toBe(false)
  })

  it('rechaza cuando falta la contraseña esperada', () => {
    expect(verifyPassword(expected, undefined)).toBe(false)
    expect(verifyPassword(expected, '')).toBe(false)
  })

  it('compara texto Unicode y longitudes distintas sin lanzar', () => {
    expect(verifyPassword('ñandú-áéíóú', 'ñandú-áéíóú')).toBe(true)
    expect(verifyPassword('ñandú-áéíóú', 'ñandu-aeiou')).toBe(false)
    expect(verifyPassword('corta', 'una contraseña mucho más larga')).toBe(false)
  })

  it('usa process.env.APP_PASSWORD por defecto', () => {
    process.env.APP_PASSWORD = expected

    expect(verifyPassword(expected)).toBe(true)
    expect(verifyPassword('incorrecta')).toBe(false)
  })

  it('no lanza cuando APP_PASSWORD no está definida', () => {
    delete process.env.APP_PASSWORD

    expect(verifyPassword(expected)).toBe(false)
  })
})
