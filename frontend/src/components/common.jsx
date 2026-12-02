import { Navigate, useLocation } from 'react-router-dom'
import useAuthImage from '../hooks/useAuthImage'
import { useAuth } from '../store/auth'
import { useUi } from '../store/ui'
import Icon from './Icon'

export function Toasts() {
  const toasts = useUi((s) => s.toasts)
  return (
    <div className="toasts" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast toast-${t.type}`}>
          {t.message}
        </div>
      ))}
    </div>
  )
}

export function Loading({ label = '불러오는 중이에요…', dark }) {
  return (
    <div className={`state ${dark ? 'dark' : ''}`} role="status">
      <span className="spinner" aria-hidden />
      <span>{label}</span>
    </div>
  )
}

export function Empty({ title = '아직 아무것도 없어요', children, icon = 'folder', dark }) {
  return (
    <div className={`state ${dark ? 'dark' : ''}`}>
      <Icon name={icon} size={36} stroke={1.4} />
      <p className="state-title">{title}</p>
      {children}
    </div>
  )
}

export function ErrorState({ message = '정보를 불러오지 못했어요.', onRetry, dark }) {
  return (
    <div className={`state ${dark ? 'dark' : ''}`} role="alert">
      <Icon name="alert" size={36} stroke={1.4} />
      <p className="state-title">{message}</p>
      {onRetry && (
        <button type="button" className={`btn btn-sm ${dark ? 'btn-ghost-dark' : 'btn-outline'}`} onClick={onRetry}>
          다시 시도
        </button>
      )}
    </div>
  )
}

export function Pagination({ page, totalPages, onChange }) {
  if (!totalPages || totalPages <= 1) return null
  const start = Math.max(0, Math.min(page - 2, totalPages - 5))
  const pages = Array.from({ length: Math.min(5, totalPages) }, (_, i) => start + i)
  return (
    <nav className="pagination" aria-label="페이지">
      <button type="button" disabled={page === 0} onClick={() => onChange(page - 1)} aria-label="이전 페이지">
        <Icon name="left" size={16} />
      </button>
      {pages.map((p) => (
        <button key={p} type="button" className={p === page ? 'active' : ''} aria-current={p === page ? 'page' : undefined} onClick={() => onChange(p)}>
          {p + 1}
        </button>
      ))}
      <button type="button" disabled={page >= totalPages - 1} onClick={() => onChange(page + 1)} aria-label="다음 페이지">
        <Icon name="right" size={16} />
      </button>
    </nav>
  )
}

export function RequireAuth({ children }) {
  const { token, ready } = useAuth()
  const location = useLocation()
  if (!ready) return <Loading />
  if (!token) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />
  return children
}

export function RequireAdmin({ children }) {
  const { user, ready, token } = useAuth()
  if (!ready || (token && !user)) return <Loading />
  if (!user) return <Navigate to="/login?next=/admin" replace />
  if (user.role !== 'ADMIN') return <Navigate to="/" replace />
  return children
}


export function AuthImage({ id, variant = 'thumb', alt, className }) {
  const { url, error } = useAuthImage(id, variant)
  if (error) return <div className={`auth-img-fallback ${className || ''}`}><Icon name="image" /></div>
  if (!url) return <div className={`skeleton ${className || ''}`} />
  return <img src={url} alt={alt} className={className} loading="lazy" />
}
