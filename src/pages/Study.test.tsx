import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { StudyProvider } from '../context/StudyContext'
import { STORAGE_KEY } from '../lib/storage'
import { Study } from './Study'

describe('sesión de estudio', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('revela una tarjeta y avanza a la siguiente', async () => {
    const user = userEvent.setup()

    render(
      <MemoryRouter>
        <StudyProvider>
          <Study />
        </StudyProvider>
      </MemoryRouter>,
    )

    const reveal = await screen.findByRole('button', {
      name: /mostrar respuesta/i,
    })
    expect(screen.getByText('Reconocimiento')).toBeInTheDocument()

    await user.click(reveal)
    const good = screen.getByRole('button', { name: /bien/i })
    await user.click(good)

    expect(await screen.findByText('Producción')).toBeInTheDocument()

    await waitFor(() => {
      const saved = window.localStorage.getItem(STORAGE_KEY)
      expect(saved).toContain('quintaesencial:reconocimiento')
    })
  })

  it('completa la sesión diaria y guarda las doce tarjetas', async () => {
    const user = userEvent.setup()

    render(
      <MemoryRouter>
        <StudyProvider>
          <Study />
        </StudyProvider>
      </MemoryRouter>,
    )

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
      const saved = JSON.parse(
        window.localStorage.getItem(STORAGE_KEY) ?? '{}',
      )
      expect(Object.keys(saved.reviews)).toHaveLength(12)
      expect(saved.streak.current).toBe(1)
    })
  })
})
