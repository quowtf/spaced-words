import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { StudyProvider } from '../context/StudyContext'
import { STORAGE_KEY } from '../lib/storage'
import {
  createEmptyStudyData,
  prepareSession,
  todayISO,
} from '../lib/srs'
import { words } from '../lib/words'
import { Home } from './Home'

function renderHome() {
  return render(
    <MemoryRouter>
      <StudyProvider>
        <Home />
      </StudyProvider>
    </MemoryRouter>,
  )
}

describe('inicio', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('anuncia las tres palabras nuevas del día', () => {
    renderHome()

    expect(
      screen.getByText(/3 palabras disponibles hoy/i),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/hoy toca presentar 3 palabras nuevas/i),
    ).toBeInTheDocument()
  })

  it('no ofrece palabras nuevas si ya se introdujeron las tres de hoy', () => {
    const today = todayISO()
    const data = prepareSession(words, createEmptyStudyData(), today).data
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data))

    renderHome()

    expect(
      screen.getByText(/hoy ya presentamos las palabras nuevas del día/i),
    ).toBeInTheDocument()
    expect(
      screen.queryByText(/palabras disponibles hoy/i),
    ).not.toBeInTheDocument()
  })
})
