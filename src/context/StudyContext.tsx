import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { ApiError, apiRequest } from '../lib/api'
import { loadCache, saveCache } from '../lib/cache'
import {
  getCardsToday,
  getDueCount,
  getMasteredCount,
  getNewAvailableCount,
  getWordProgress,
  gradeCard as gradeCardInData,
  prepareSession,
  todayISO,
} from '../lib/srs'
import {
  createEmptyStudyData,
  isStudyDataEmpty,
} from '../../shared/studySchema'
import { words as allWords } from '../lib/words'
import { loadStudyData, STORAGE_KEY } from '../lib/storage'
import type {
  ReviewGrade,
  StudyCard,
  StudyData,
  WordProgress,
} from '../types/study'
import type { Word } from '../types/word'
import { useAuth } from './AuthContext'

export type PersistenceMode = 'loading' | 'server' | 'cache-readonly' | 'error'

interface StudyContextValue {
  data: StudyData
  words: Word[]
  today: string
  dueCount: number
  newAvailableCount: number
  masteredCount: number
  cardsToday: number
  storageWarning: string | null
  persistenceMode: PersistenceMode
  version: number
  retryLoad: () => void
  importCandidate: StudyData | null
  importError: string | null
  importLegacyProgress: () => Promise<void>
  dismissImport: () => void
  startSession: () => StudyCard[]
  gradeCard: (card: StudyCard, grade: ReviewGrade) => void
  getProgress: (wordId: string) => WordProgress
}

interface ServerStateResponse {
  data: StudyData
  version: number
  updatedAt: string
}

const OFFLINE_WARNING =
  'Sin conexión: estás viendo la última copia guardada. Los cambios no se guardarán.'

const SAVE_ERROR_WARNING =
  'No se pudo guardar el progreso. Revisa tu conexión; el siguiente cambio volverá a intentarlo.'

const CONFLICT_WARNING =
  'Había cambios más recientes en otro dispositivo. Se recargó el progreso del servidor.'

const IMPORT_ERROR =
  'No se pudo importar el progreso. Tu copia local sigue guardada; inténtalo de nuevo.'

const StudyContext = createContext<StudyContextValue | null>(null)

export function StudyProvider({ children }: { children: ReactNode }) {
  const { markAnonymous } = useAuth()
  const [data, setData] = useState<StudyData>(() => createEmptyStudyData())
  const [persistenceMode, setPersistenceMode] =
    useState<PersistenceMode>('loading')
  const [storageWarning, setStorageWarning] = useState<string | null>(null)
  const [version, setVersion] = useState(0)
  const [importCandidate, setImportCandidate] = useState<StudyData | null>(null)
  const [importError, setImportError] = useState<string | null>(null)
  const dataRef = useRef(data)
  const versionRef = useRef(version)
  const confirmedRef = useRef<string | null>(null)
  const mountedRef = useRef(true)
  const modeRef = useRef(persistenceMode)
  const inFlightRef = useRef(false)
  const queuedRef = useRef(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const dismissedImportRef = useRef(false)
  const importingRef = useRef(false)
  const idleWaitersRef = useRef<Array<() => void>>([])

  const today = todayISO()

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  useEffect(() => {
    modeRef.current = persistenceMode
  }, [persistenceMode])

  useEffect(() => {
    if (
      dismissedImportRef.current ||
      persistenceMode !== 'server' ||
      !isStudyDataEmpty(data)
    ) {
      setImportCandidate(null)
      return
    }

    const legacy = loadStudyData()
    if (legacy.warning || isStudyDataEmpty(legacy.data)) {
      setImportCandidate(null)
      return
    }

    setImportCandidate(legacy.data)
  }, [persistenceMode, data])

  const loadState = useCallback(async () => {
    setPersistenceMode('loading')
    setStorageWarning(null)

    try {
      const state = await apiRequest<ServerStateResponse>('/api/state')
      if (!mountedRef.current) {
        return
      }

      dataRef.current = state.data
      versionRef.current = state.version
      confirmedRef.current = JSON.stringify(state.data)
      setData(state.data)
      setVersion(state.version)
      saveCache({
        data: state.data,
        version: state.version,
        syncedAt: new Date().toISOString(),
      })
      setPersistenceMode('server')
    } catch (error) {
      if (!mountedRef.current) {
        return
      }

      if (error instanceof ApiError && error.status === 401) {
        markAnonymous()
        return
      }

      const cache = loadCache()
      if (cache) {
        dataRef.current = cache.data
        versionRef.current = cache.version
        confirmedRef.current = JSON.stringify(cache.data)
        setData(cache.data)
        setVersion(cache.version)
        setStorageWarning(OFFLINE_WARNING)
        setPersistenceMode('cache-readonly')
        return
      }

      setPersistenceMode('error')
    }
  }, [markAnonymous])

  useEffect(() => {
    void loadState()
  }, [loadState])

  const retryLoad = useCallback(() => {
    void loadState()
  }, [loadState])

  const refreshFromServer = useCallback(async () => {
    try {
      const state = await apiRequest<ServerStateResponse>('/api/state')
      if (!mountedRef.current) {
        return
      }

      dataRef.current = state.data
      versionRef.current = state.version
      confirmedRef.current = JSON.stringify(state.data)
      setData(state.data)
      setVersion(state.version)
      saveCache({
        data: state.data,
        version: state.version,
        syncedAt: new Date().toISOString(),
      })
      setStorageWarning(CONFLICT_WARNING)
    } catch (error) {
      if (!mountedRef.current) {
        return
      }

      if (error instanceof ApiError && error.status === 401) {
        markAnonymous()
        return
      }

      setStorageWarning(SAVE_ERROR_WARNING)
    }
  }, [markAnonymous])

  const flushRef = useRef<() => Promise<void>>(async () => {})

  const flush = useCallback(async () => {
    if (modeRef.current !== 'server') {
      return
    }

    if (inFlightRef.current) {
      queuedRef.current = true
      return
    }

    const snapshot = dataRef.current
    const serialized = JSON.stringify(snapshot)
    if (serialized === confirmedRef.current) {
      return
    }

    inFlightRef.current = true

    try {
      const result = await apiRequest<{ version: number; updatedAt: string }>(
        '/api/state',
        {
          method: 'PUT',
          body: JSON.stringify({
            data: snapshot,
            version: versionRef.current,
          }),
        },
      )

      if (!mountedRef.current) {
        return
      }

      versionRef.current = result.version
      setVersion(result.version)
      confirmedRef.current = serialized
      saveCache({
        data: snapshot,
        version: result.version,
        syncedAt: new Date().toISOString(),
      })
      setStorageWarning(null)
    } catch (error) {
      if (!mountedRef.current) {
        return
      }

      if (error instanceof ApiError && error.status === 401) {
        queuedRef.current = false
        markAnonymous()
        return
      }

      if (error instanceof ApiError && error.status === 409) {
        queuedRef.current = false
        if (timerRef.current) {
          clearTimeout(timerRef.current)
          timerRef.current = null
        }
        await refreshFromServer()
        return
      }

      setStorageWarning(SAVE_ERROR_WARNING)
    } finally {
      inFlightRef.current = false
      const waiters = idleWaitersRef.current
      idleWaitersRef.current = []
      for (const resolve of waiters) {
        resolve()
      }
      if (mountedRef.current && queuedRef.current) {
        queuedRef.current = false
        void flushRef.current()
      }
    }
  }, [markAnonymous, refreshFromServer])

  useEffect(() => {
    flushRef.current = flush
  }, [flush])

  useEffect(() => {
    if (persistenceMode !== 'server') {
      return
    }

    const serialized = JSON.stringify(data)
    if (serialized === confirmedRef.current) {
      return
    }

    if (timerRef.current) {
      clearTimeout(timerRef.current)
    }

    timerRef.current = setTimeout(() => {
      timerRef.current = null
      void flush()
    }, 400)

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
        timerRef.current = null
      }
    }
  }, [data, persistenceMode, flush])

  const waitForIdle = useCallback(async () => {
    if (!inFlightRef.current) {
      return
    }
    await new Promise<void>((resolve) => {
      idleWaitersRef.current.push(resolve)
    })
  }, [])

  const dismissImport = useCallback(() => {
    dismissedImportRef.current = true
    setImportCandidate(null)
    setImportError(null)
  }, [])

  const importLegacyProgress = useCallback(async () => {
    const candidate = importCandidate
    if (!candidate || importingRef.current) {
      return
    }

    importingRef.current = true
    setImportError(null)
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }

    try {
      await waitForIdle()
      const result = await apiRequest<{ version: number; updatedAt: string }>(
        '/api/state',
        {
          method: 'PUT',
          body: JSON.stringify({
            data: candidate,
            version: versionRef.current,
          }),
        },
      )

      if (!mountedRef.current) {
        return
      }

      versionRef.current = result.version
      setVersion(result.version)
      dataRef.current = candidate
      confirmedRef.current = JSON.stringify(candidate)
      setData(candidate)
      saveCache({
        data: candidate,
        version: result.version,
        syncedAt: new Date().toISOString(),
      })
      try {
        window.localStorage.removeItem(STORAGE_KEY)
      } catch {
        // Si no se puede borrar, la copia local queda; no es bloqueante.
      }
      dismissedImportRef.current = true
      setImportCandidate(null)
      setImportError(null)
      setStorageWarning(null)
    } catch (error) {
      if (!mountedRef.current) {
        return
      }

      if (error instanceof ApiError && error.status === 401) {
        markAnonymous()
        return
      }

      if (error instanceof ApiError && error.status === 409) {
        queuedRef.current = false
        await refreshFromServer()
        setImportError(IMPORT_ERROR)
        return
      }

      setImportError(IMPORT_ERROR)
    } finally {
      importingRef.current = false
    }
  }, [importCandidate, markAnonymous, refreshFromServer, waitForIdle])

  const startSession = useCallback(() => {
    const prepared = prepareSession(allWords, dataRef.current, today)
    dataRef.current = prepared.data
    setData(prepared.data)
    return prepared.cards
  }, [today])

  const gradeCard = useCallback(
    (card: StudyCard, grade: ReviewGrade) => {
      setData((previous) => {
        const next = gradeCardInData(previous, card, grade, today)
        dataRef.current = next
        return next
      })
    },
    [today],
  )

  const dueCount = useMemo(() => getDueCount(data, today), [data, today])
  const newAvailableCount = useMemo(
    () => getNewAvailableCount(allWords, data),
    [data],
  )
  const masteredCount = useMemo(
    () => getMasteredCount(allWords, data),
    [data],
  )
  const cardsToday = useMemo(() => getCardsToday(data, today), [data, today])

  const getProgress = useCallback(
    (wordId: string) => getWordProgress(data, wordId),
    [data],
  )

  const value = useMemo<StudyContextValue>(
    () => ({
      data,
      words: allWords,
      today,
      dueCount,
      newAvailableCount,
      masteredCount,
      cardsToday,
      storageWarning,
      persistenceMode,
      version,
      retryLoad,
      importCandidate,
      importError,
      importLegacyProgress,
      dismissImport,
      startSession,
      gradeCard,
      getProgress,
    }),
    [
      data,
      today,
      dueCount,
      newAvailableCount,
      masteredCount,
      cardsToday,
      storageWarning,
      persistenceMode,
      version,
      retryLoad,
      importCandidate,
      importError,
      importLegacyProgress,
      dismissImport,
      startSession,
      gradeCard,
      getProgress,
    ],
  )

  if (persistenceMode === 'loading') {
    return (
      <div
        className="flex min-h-screen items-center justify-center px-5"
        role="status"
        aria-live="polite"
      >
        <p className="text-sm text-ink-soft">Cargando tu progreso…</p>
      </div>
    )
  }

  if (persistenceMode === 'error') {
    return (
      <div className="flex min-h-screen items-center justify-center px-5 py-16">
        <div className="paper-card w-full max-w-md p-7 text-center sm:p-9">
          <p className="eyebrow">Conexión</p>
          <h1 className="display-title mt-3 text-4xl text-ink">
            No se pudo cargar tu progreso.
          </h1>
          <p className="mt-3 text-sm leading-6 text-ink-soft">
            El servidor no respondió y este navegador no tiene una copia
            guardada. Revisa tu conexión y vuelve a intentarlo.
          </p>
          <button
            type="button"
            onClick={retryLoad}
            className="mt-6 inline-flex rounded-full bg-ink px-5 py-3 text-sm font-medium text-paper transition hover:bg-terracotta-dark"
          >
            Reintentar
          </button>
        </div>
      </div>
    )
  }

  return <StudyContext.Provider value={value}>{children}</StudyContext.Provider>
}

export function useStudy(): StudyContextValue {
  const context = useContext(StudyContext)
  if (!context) {
    throw new Error('useStudy debe usarse dentro de StudyProvider')
  }
  return context
}
