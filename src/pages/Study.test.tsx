import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CACHE_KEY } from '../lib/cache'
import { STORAGE_KEY } from '../lib/storage'
import { mockApi, renderWithStudy } from '../test/study'
import { Study } from './Study'

function cachedData() {
  const raw = window.localStorage.getItem(CACHE_KEY)
  return raw ? JSON.parse(raw).data : null
}

describe('sesión de estudio', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('revela una tarjeta y avanza a la siguiente', async () => {
    const user = userEvent.setup()
    mockApi()

    renderWithStudy(<Study />)

    const reveal = await screen.findByRole('button', {
      name: /mostrar respuesta/i,
    })
    expect(screen.getByText('Reconocimiento')).toBeInTheDocument()

    await user.click(reveal)
    const good = screen.getByRole('button', { name: /bien/i })
    await user.click(good)

    expect(await screen.findByText('Producción')).toBeInTheDocument()

    await waitFor(() => {
      expect(JSON.stringify(cachedData())).toContain(
        'quintaesencial:reconocimiento',
      )
    })
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull()
  })

  it('completa la sesión diaria y guarda las doce tarjetas', async () => {
    const user = userEvent.setup()
    mockApi()

    renderWithStudy(<Study />)

    for (let index = 0; index < 12; index += 1) {
      const reveal = await screen.findByRole('button', {
        name: /mostrar respuesta/i,
      })
      await user.click(reveal)
      await user.click(screen.getByRole('button', { name: /bien/i }))
    }

    expect(
      await screen.findByRole('heading', { name: /buen trabajo/i }),
    ).toBeInTheDocument()

    await waitFor(() => {
      const data = cachedData()
      expect(Object.keys(data.reviews)).toHaveLength(12)
      expect(data.streak.current).toBe(1)
    })
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull()
  })
})
