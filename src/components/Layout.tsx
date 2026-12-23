import { useState } from 'react'
import {
  Flame,
  House,
  Layers,
  Library,
  LogOut,
  Play,
  TriangleAlert,
} from 'lucide-react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useStudy } from '../context/StudyContext'
import { ImportProgressBanner } from './ImportProgressBanner'

const navItems = [
  { to: '/', label: 'Inicio', icon: House, end: true },
  { to: '/biblioteca', label: 'Biblioteca', icon: Library, end: false },
  { to: '/cartas', label: 'Cartas', icon: Layers, end: false },
  { to: '/estudiar', label: 'Estudiar', icon: Play, end: false },
]

function navLinkClass(isActive: boolean): string {
  return `rounded-full px-3 py-2 text-sm transition ${
    isActive
      ? 'bg-paper-deep text-ink'
      : 'text-ink-soft hover:bg-paper-deep/60 hover:text-ink'
  }`
}

export function Layout() {
  const { data, storageWarning } = useStudy()
  const { logout } = useAuth()
  const [closingSession, setClosingSession] = useState(false)
  const streak = data.streak.current

  async function handleLogout() {
    if (closingSession) {
      return
    }
    setClosingSession(true)
    await logout()
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header
        className="sticky top-0 z-40 border-b border-line/80 bg-paper/85 backdrop-blur-md"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-2.5 sm:px-8 sm:py-4">
          <Link to="/" className="flex items-center gap-2.5 sm:gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-terracotta text-paper sm:h-9 sm:w-9">
              <span className="font-display text-base italic leading-none sm:text-lg">s</span>
            </span>
            <span className="leading-none">
              <span className="block font-display text-lg font-medium tracking-tight text-ink sm:text-xl">
                spaced words
              </span>
              <span className="mt-1 hidden text-[9px] font-medium uppercase tracking-[0.22em] text-ink-soft sm:block">
                vocabulario en contexto
              </span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Principal">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => navLinkClass(isActive)}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {streak > 0 && (
              <span className="hidden items-center gap-1.5 rounded-full border border-line bg-card px-3 py-2 text-xs font-medium text-ink-soft sm:flex">
                <Flame size={14} className="text-terracotta" aria-hidden="true" />
                {streak} {streak === 1 ? 'día' : 'días'}
              </span>
            )}
            <Link
              to="/estudiar"
              className="hidden rounded-full bg-ink px-4 py-2.5 text-sm font-medium text-paper transition hover:bg-terracotta-dark sm:inline-flex"
            >
              Estudiar
            </Link>
            <button
              type="button"
              onClick={() => void handleLogout()}
              disabled={closingSession}
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-card px-2.5 py-1.5 text-xs font-medium text-ink-soft transition hover:border-terracotta/40 hover:text-ink disabled:cursor-not-allowed disabled:opacity-60 sm:px-3 sm:py-2"
            >
              <LogOut size={14} aria-hidden="true" />
              <span className="hidden sm:inline">Cerrar sesión</span>
            </button>
          </div>
        </div>

        {storageWarning && (
          <div className="border-t border-warning/20 bg-warning/10">
            <div className="mx-auto flex w-full max-w-6xl items-start gap-2 px-5 py-2.5 text-sm text-warning sm:px-8">
              <TriangleAlert
                size={16}
                className="mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <p>{storageWarning}</p>
            </div>
          </div>
        )}

        <ImportProgressBanner />
      </header>

      <main className="page-shell flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-line/70 pb-24 pt-6 md:pb-6">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-5 text-xs leading-5 text-ink-soft sm:px-8 md:flex-row md:items-center md:justify-between">
          <p>
            Contenido basado en RAE y ASALE. Las fuentes de cada palabra están en
            su ficha.
          </p>
          <p>Progreso guardado en tu cuenta.</p>
        </div>
      </footer>

      <nav
        className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-card/95 backdrop-blur-md md:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        aria-label="Navegación móvil"
      >
        <div className="grid grid-cols-4">
          {navItems.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex flex-col items-center gap-1 px-2 py-3 text-[11px] font-medium transition ${
                    isActive ? 'text-terracotta' : 'text-ink-soft'
                  }`
                }
              >
                <Icon size={19} aria-hidden="true" />
                {item.label}
              </NavLink>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
