import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Icon from '../../components/Icon'
import Logo from '../../components/Logo'
import NotificationBell from '../../components/NotificationBell'
import { tierLabel, useAuth } from '../../store/auth'
import { MODES } from './constants'

/** 모드 탭: 선택된 탭은 흰 알약. 좌우 방향키·Home·End로 전환(WAI-ARIA tabs). */
export function ModeTabs({ mode, onChange, disabled }) {
  const refs = useRef([])
  const onKey = (e, i) => {
    let next = null
    if (e.key === 'ArrowRight') next = (i + 1) % MODES.length
    if (e.key === 'ArrowLeft') next = (i - 1 + MODES.length) % MODES.length
    if (e.key === 'Home') next = 0
    if (e.key === 'End') next = MODES.length - 1
    if (next === null) return
    e.preventDefault()
    onChange(MODES[next].key)
    refs.current[next]?.focus()
  }
  return (
    <div className="mode-tabs" role="tablist" aria-label="생성 모드" data-guide="modes">
      {MODES.map((m, i) => (
        <button
          key={m.key}
          ref={(el) => (refs.current[i] = el)}
          type="button"
          role="tab"
          id={`tab-${m.key}`}
          aria-selected={mode === m.key}
          aria-controls="create-workspace"
          tabIndex={mode === m.key ? 0 : -1}
          className="mode-tab"
          onClick={() => onChange(m.key)}
          onKeyDown={(e) => onKey(e, i)}
          disabled={disabled}
          title={m.desc}
        >
          {m.label}
        </button>
      ))}
    </div>
  )
}

function ProfileMenu({ user }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const logout = useAuth((s) => s.logout)
  const navigate = useNavigate()
  useEffect(() => {
    if (!open) return undefined
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false)
    const key = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', key)
    }
  }, [open])
  return (
    <div className="profile" ref={ref}>
      <button type="button" className="profile-btn" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <span className="avatar" aria-hidden>
          {user.nickname.slice(0, 1)}
          <span className="online-indicator" />
        </span>
        <span className="profile-text">
          <span className="profile-name">{user.nickname}님 환영합니다</span>
          <span className={`profile-role ${user.tier === 'SUBSCRIBER' ? 'sub' : ''}`}>{tierLabel(user)}</span>
        </span>
        <Icon name="down" size={16} />
      </button>
      {open && (
        <div className="profile-menu" role="menu">
          <Link role="menuitem" to="/create/history" onClick={() => setOpen(false)}>내 작업함</Link>
          <Link role="menuitem" to="/mypage" onClick={() => setOpen(false)}>마이페이지</Link>
          <Link role="menuitem" to="/store" onClick={() => setOpen(false)}>스토어</Link>
          {user.role === 'ADMIN' && <Link role="menuitem" to="/admin" onClick={() => setOpen(false)}>관리자</Link>}
          <button
            type="button"
            role="menuitem"
            className="danger"
            onClick={() => {
              logout()
              navigate('/')
            }}
          >
            로그아웃
          </button>
        </div>
      )}
    </div>
  )
}

export default function CreateHeader({ mode, onModeChange, onGuide, busy }) {
  const user = useAuth((s) => s.user)
  const usage = user?.usage
  return (
    <header className="create-header">
      <div className="create-header-row">
        <Logo height={22} />
        <ModeTabs mode={mode} onChange={onModeChange} disabled={busy} />
        <div className="create-header-right">
          <button type="button" className="guide-btn" onClick={onGuide} aria-label="사용자 가이드 다시 보기">
            <Icon name="info" size={18} />
            <span>가이드</span>
          </button>
          {user ? (
            <>
              <span className={`usage-chip ${usage && !usage.unlimited && usage.remaining === 0 ? 'empty' : ''}`} title="오늘 남은 생성 횟수">
                <Icon name="sparkle" size={14} />
                {usage?.unlimited ? '무제한' : `오늘 ${usage?.remaining ?? '-'}/${usage?.limit ?? '-'}회`}
              </span>
              <NotificationBell />
              <ProfileMenu user={user} />
            </>
          ) : (
            <div className="auth-links">
              <Link to="/store" className="btn btn-sm btn-ghost-dark">스토어로 이동하기</Link>
              <Link to="/login?next=/create" className="btn btn-sm btn-ghost-dark">로그인</Link>
              <Link to="/signup" className="btn btn-sm btn-primary">회원가입</Link>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
