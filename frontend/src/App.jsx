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
const MyPage = lazy(() => import('./pages/mypage/MyPage'))
const AdminPage = lazy(() => import('./pages/admin/AdminPage'))
const StoreLayout = lazy(() => import('./pages/store/StoreLayout'))
const StoreHome = lazy(() => import('./pages/store/StoreHome'))
const ProductList = lazy(() => import('./pages/store/ProductList'))
const ProductDetail = lazy(() => import('./pages/store/ProductDetail'))
const CartPage = lazy(() => import('./pages/store/CartPage'))
const CheckoutPage = lazy(() => import('./pages/store/CheckoutPage'))
const OrderCompletePage = lazy(() => import('./pages/store/OrderCompletePage'))
const SubscribePage = lazy(() => import('./pages/store/SubscribePage'))
const SellPage = lazy(() => import('./pages/store/SellPage'))
const NoticePage = lazy(() => import('./pages/store/NoticePage'))
const InquiryPage = lazy(() => import('./pages/store/InquiryPage'))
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
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/create" element={<CreatePage />} />
          <Route path="/create/history" element={<RequireAuth><HistoryPage /></RequireAuth>} />
          <Route path="/share/:token" element={<SharePage />} />
          <Route path="/store" element={<StoreLayout />}>
            <Route index element={<StoreHome />} />
            <Route path="products" element={<ProductList />} />
            <Route path="products/:id" element={<ProductDetail />} />
            <Route path="cart" element={<RequireAuth><CartPage /></RequireAuth>} />
            <Route path="checkout/:orderId" element={<RequireAuth><CheckoutPage /></RequireAuth>} />
            <Route path="order-complete/:orderId" element={<RequireAuth><OrderCompletePage /></RequireAuth>} />
            <Route path="subscribe" element={<SubscribePage />} />
            <Route path="sell" element={<RequireAuth><SellPage /></RequireAuth>} />
            <Route path="notices" element={<NoticePage />} />
            <Route path="notices/:id" element={<NoticePage />} />
            <Route path="inquiries" element={<RequireAuth><InquiryPage /></RequireAuth>} />
          </Route>
          <Route path="/mypage" element={<RequireAuth><MyPage /></RequireAuth>} />
          <Route path="/admin" element={<RequireAdmin><AdminPage /></RequireAdmin>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      <Toasts />
    </>
  )
}
