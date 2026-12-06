import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { LOGO_SRC as logo } from '../../components/Logo'
import Icon from '../../components/Icon'
import LearnMore from '../../components/LearnMore'
import NotificationBell from '../../components/NotificationBell'
import { roleLabel, useAuth } from '../../store/auth'
import LegacyIcon from './LegacyIcon'
import { MODES } from './constants'

/** 원본 사이드바의 카테2~5 자리에 생성 모드를 둔다(아이콘도 원본 sample4·1·2·3 순서). */
const MODE_ICONS = { OBJECT: 'sample4', SPRITE: 'sample1', UI: 'sample2', ANIMATION: 'sample3' }

function Profile({ user }) {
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
        <span className="profile-pic" aria-hidden>
          {user.nickname.slice(0, 1)}
        </span>
        <span className="profile-text">
          <span className="online-indicator" aria-hidden />
          <span className="name">{user.nickname}님이 접속하셨습니다.</span>
          <span className="role">{user.demo ? '데모회원 · 생성 횟수를 방문자와 함께 써요' : roleLabel(user)}</span>
        </span>
      </button>
      {open && (
        <div className="profile-menu" role="menu">
          <Link role="menuitem" to="/create/history" onClick={() => setOpen(false)}>내 작업함</Link>
          <Link role="menuitem" to="/mypage" onClick={() => setOpen(false)}>마이페이지</Link>
          {user.role === 'ADMIN' && <Link role="menuitem" to="/admin" onClick={() => setOpen(false)}>관리자</Link>}
          <button type="button" role="menuitem" className="danger" onClick={() => { logout(); navigate('/') }}>
            로그아웃
          </button>
        </div>
      )}
    </div>
  )
}

/** cta = 오른쪽 위 이동 버튼. 생성 페이지는 내 작업함으로, 다른 페이지는 생성 페이지로 보낸다. */
export default function CreateHeader({ cta = { to: '/create/history', label: '내 작업함으로 이동하기' } }) {
  const user = useAuth((s) => s.user)
  const usage = user?.usage
  return (
    <header className="header">
      <Link to="/" className="logo" aria-label="히어로팩토리 홈">
        <img src={logo} alt="히어로팩토리" className="logo-img" />
      </Link>

      {user && <Profile user={user} />}

      <div className="header-buttons">
        {user ? (
          <>
            <span className={`usage-chip ${usage && !usage.unlimited && usage.remaining === 0 ? 'empty' : ''}`} title="오늘 남은 생성 횟수">
              {usage?.unlimited ? '생성 무제한' : `오늘 ${usage?.remaining ?? '-'}/${usage?.limit ?? '-'}회`}
            </span>
            <NotificationBell />
            <LearnMore to={cta.to}>{cta.label}</LearnMore>
          </>
        ) : (
          <>
            <LearnMore to="/">홈으로 이동하기</LearnMore>
            <Link to="/login?next=/create" className="button-38">로그인</Link>
            <Link to="/signup" className="button-38">회원가입</Link>
          </>
        )}
      </div>
    </header>
  )
}

/**
 * 원본 .text-sidebar: 홈 / 모드 4개 / 내 작업함 · 마이페이지 / (여백) / 인포 / 로그아웃.
 * 선택된 항목은 파란 글자 + 왼쪽 파란 선. onModeChange 가 없으면(내 작업함 · 마이페이지) 모드는 생성 페이지로 가는 링크가 된다.
 */
export function Sidebar({ mode, onModeChange, onGuide, busy }) {
  const user = useAuth((s) => s.user)
  const logout = useAuth((s) => s.logout)
  const navigate = useNavigate()
  const refs = useRef([])

  const onKey = (e, i) => {
    let next = null
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = (i + 1) % MODES.length
    if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = (i - 1 + MODES.length) % MODES.length
    if (next === null) return
    e.preventDefault()
    onModeChange(MODES[next].key)
    refs.current[next]?.focus()
  }

  return (
    <nav className="text-sidebar" aria-label="생성 메뉴">
      <Link to="/" className="sidebar-button">
        <LegacyIcon name="home" className="sidebar-icon" />홈
      </Link>
      {!onModeChange && (
        <div className="sidebar-modes">
          {MODES.map((m) => (
            <Link key={m.key} to={`/create?mode=${m.key}`} className="sidebar-button" title={m.desc}>
              <LegacyIcon name={MODE_ICONS[m.key]} className="sidebar-icon" />
              {m.label}
            </Link>
          ))}
        </div>
      )}
      {onModeChange && (
      <div className="sidebar-modes" role="tablist" aria-label="생성 모드" aria-orientation="vertical" data-guide="modes">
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
            className={`sidebar-button ${mode === m.key ? 'active' : ''}`}
            onClick={() => onModeChange(m.key)}
            onKeyDown={(e) => onKey(e, i)}
            disabled={busy}
            title={m.desc}
          >
            <LegacyIcon name={MODE_ICONS[m.key]} className="sidebar-icon" />
            {m.label}
          </button>
        ))}
      </div>
      )}
      {user && (
        <div className="sidebar-mine">
          <NavLink to="/create/history" className={({ isActive }) => `sidebar-button ${isActive ? 'active' : ''}`}>
            <Icon name="folder" size={18} className="sidebar-icon" />내 작업함
          </NavLink>
          <NavLink to="/mypage" className={({ isActive }) => `sidebar-button ${isActive ? 'active' : ''}`}>
            <Icon name="user" size={18} className="sidebar-icon" />마이페이지
          </NavLink>
        </div>
      )}
      <div className="flex-grow" />
      {onGuide && (
        <button type="button" className="sidebar-button" onClick={onGuide}>
          <LegacyIcon name="info" className="sidebar-icon" />인포
        </button>
      )}
      {user && (
        <button type="button" className="sidebar-button logout" onClick={() => { logout(); navigate('/') }}>
          <LegacyIcon name="logout" className="sidebar-icon" />로그아웃
        </button>
      )}
    </nav>
  )
}
