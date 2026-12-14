import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { StudyProvider } from './context/StudyContext'
import { Home } from './pages/Home'
import { Library } from './pages/Library'
import { NotFound } from './pages/NotFound'
import { Study } from './pages/Study'
import { WordDetail } from './pages/WordDetail'

export default function App() {
  return (
    <BrowserRouter>
      <StudyProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="biblioteca" element={<Library />} />
            <Route path="palabra/:slug" element={<WordDetail />} />
            <Route path="estudiar" element={<Study />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </StudyProvider>
    </BrowserRouter>
  )
}
