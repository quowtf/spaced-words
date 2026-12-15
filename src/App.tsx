import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { RequireAuth } from './components/RequireAuth'
import { AuthProvider } from './context/AuthContext'
import { StudyProvider } from './context/StudyContext'
import { Cards } from './pages/Cards'
import { Home } from './pages/Home'
import { Library } from './pages/Library'
import { Login } from './pages/Login'
import { NotFound } from './pages/NotFound'
import { Study } from './pages/Study'
import { WordDetail } from './pages/WordDetail'

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        element={
          <RequireAuth>
            <StudyProvider>
              <Layout />
            </StudyProvider>
          </RequireAuth>
        }
      >
        <Route index element={<Home />} />
        <Route path="biblioteca" element={<Library />} />
        <Route path="cartas" element={<Cards />} />
        <Route path="palabra/:slug" element={<WordDetail />} />
        <Route path="estudiar" element={<Study />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}
