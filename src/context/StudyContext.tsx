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
import { words as allWords } from '../lib/words'
import { loadStudyData, saveStudyData } from '../lib/storage'
import type {
  ReviewGrade,
  StudyCard,
  StudyData,
  WordProgress,
} from '../types/study'
import type { Word } from '../types/word'

interface StudyContextValue {
  data: StudyData
  words: Word[]
  today: string
  dueCount: number
  newAvailableCount: number
  masteredCount: number
  cardsToday: number
  storageWarning: string | null
  startSession: () => StudyCard[]
  gradeCard: (card: StudyCard, grade: ReviewGrade) => void
  getProgress: (wordId: string) => WordProgress
}

const StudyContext = createContext<StudyContextValue | null>(null)

export function StudyProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(() => loadStudyData())
  const [data, setData] = useState<StudyData>(initial.data)
  const [storageWarning, setStorageWarning] = useState<string | null>(
    initial.warning,
  )
  const dataRef = useRef(data)

  const today = todayISO()

  useEffect(() => {
    dataRef.current = data
    const error = saveStudyData(data)
    if (error) {
      setStorageWarning(error)
    }
  }, [data])

  const startSession = useCallback(() => {
    const prepared = prepareSession(allWords, dataRef.current, today)
    dataRef.current = prepared.data
    setData(prepared.data)
    return prepared.cards
  }, [today])

  const gradeCard = useCallback((card: StudyCard, grade: ReviewGrade) => {
    setData((previous) => {
      const next = gradeCardInData(previous, card, grade, today)
      dataRef.current = next
      return next
    })
  }, [today])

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
      startSession,
      gradeCard,
      getProgress,
    ],
  )

  return <StudyContext.Provider value={value}>{children}</StudyContext.Provider>
}

export function useStudy(): StudyContextValue {
  const context = useContext(StudyContext)
  if (!context) {
    throw new Error('useStudy debe usarse dentro de StudyProvider')
  }
  return context
}
