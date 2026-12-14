import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { StudyProvider } from '../context/StudyContext'
import { words } from '../lib/words'
import { Cards } from './Cards'

function renderCards() {
  return render(
    <MemoryRouter>
      <StudyProvider>
        <Cards />
      </StudyProvider>
    </MemoryRouter>,
  )
}

describe('cartas', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('muestra una carta por palabra con su reverso', () => {
    renderCards()

    expect(
      screen.getByRole('heading', { name: 'El mazo' }),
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
    renderCards()

    const [frontButton] = screen.getAllByRole('button', {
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
