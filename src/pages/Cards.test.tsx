import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { words } from '../lib/words'
import { mockApi, renderWithStudy } from '../test/study'
import { Cards } from './Cards'

describe('cartas', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('muestra una carta por palabra con su reverso', async () => {
    mockApi()
    renderWithStudy(<Cards />)

    expect(
      await screen.findByRole('heading', { name: 'El mazo' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(`${words.length} cartas en el mazo`),
    ).toBeInTheDocument()
    expect(
      screen.getAllByRole('link', { name: /detalles/i }),
    ).toHaveLength(words.length)
  })

  it('voltea la primera carta y la devuelve', async () => {
    const user = userEvent.setup()
    mockApi()
    renderWithStudy(<Cards />)

    const [frontButton] = await screen.findAllByRole('button', {
      name: /ver el reverso/i,
    })
    expect(frontButton).toHaveAttribute('aria-pressed', 'false')

    await user.click(frontButton)
    expect(frontButton).toHaveAttribute('aria-pressed', 'true')

    const backButton = screen.getByRole('button', {
      name: /ver el anverso de la carta ambivalencia/i,
    })
    await user.click(backButton)
    expect(frontButton).toHaveAttribute('aria-pressed', 'false')
  })
})
