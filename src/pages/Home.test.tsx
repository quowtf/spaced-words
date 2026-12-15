import { screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createEmptyStudyData,
  prepareSession,
  todayISO,
} from '../lib/srs'
import { words } from '../lib/words'
import { mockApi, renderWithStudy } from '../test/study'
import { Home } from './Home'

describe('inicio', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('anuncia las tres palabras nuevas del día', async () => {
    mockApi()
    renderWithStudy(<Home />)

    expect(
      await screen.findByText(/3 palabras disponibles hoy/i),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/hoy toca presentar 3 palabras nuevas/i),
    ).toBeInTheDocument()
  })

  it('no ofrece palabras nuevas si ya se introdujeron las tres de hoy', async () => {
    const today = todayISO()
    const data = prepareSession(words, createEmptyStudyData(), today).data
    mockApi({ data })

    renderWithStudy(<Home />)

    expect(
      await screen.findByText(/hoy ya presentamos las palabras nuevas del día/i),
    ).toBeInTheDocument()
    expect(
      screen.queryByText(/palabras disponibles hoy/i),
    ).not.toBeInTheDocument()
  })
})
