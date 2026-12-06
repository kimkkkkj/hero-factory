import { Suspense, lazy, useEffect } from 'react'
import { Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { setUnauthorizedHandler } from './api/client'
import { Loading, RequireAdmin, RequireAuth, Toasts } from './components/common'
import { useAuth } from './store/auth'
import HomePage from './pages/home/HomePage'

const CreatePage = lazy(() => import('./pages/create/CreatePage'))
const HistoryPage = lazy(() => import('./pages/create/HistoryPage'))
const SharePage = lazy(() => import('./pages/share/SharePage'))
const LoginPage = lazy(() => import('./pages/auth/LoginPage'))
const SignupPage = lazy(() => import('./pages/auth/SignupPage'))
const ForgotPage = lazy(() => import('./pages/auth/ForgotPage'))
const ResetPage = lazy(() => import('./pages/auth/ResetPage'))
const MyPage = lazy(() => import('./pages/mypage/MyPage'))
const AdminPage = lazy(() => import('./pages/admin/AdminPage'))
const NotFound = lazy(() => import('./pages/NotFound'))

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

export default function App() {
  const init = useAuth((s) => s.init)
  const logout = useAuth((s) => s.logout)
  const navigate = useNavigate()

  useEffect(() => {
    init()
  }, [init])

  useEffect(() => {
    // 토큰이 만료되거나 정지된 계정이면 세션을 비운다.
    setUnauthorizedHandler(() => {
      if (useAuth.getState().token) logout()
    })
  }, [logout, navigate])

  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<Loading full />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/forgot-password" element={<ForgotPage />} />
          <Route path="/reset-password" element={<ResetPage />} />
          <Route path="/create" element={<CreatePage />} />
          <Route path="/create/history" element={<RequireAuth><HistoryPage /></RequireAuth>} />
          <Route path="/share/:token" element={<SharePage />} />
          <Route path="/mypage" element={<RequireAuth><MyPage /></RequireAuth>} />
          <Route path="/admin" element={<RequireAdmin><AdminPage /></RequireAdmin>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      <Toasts />
    </>
  )
}
