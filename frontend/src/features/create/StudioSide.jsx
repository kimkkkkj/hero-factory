import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { generationApi } from '../../api'
import { LOGO_SRC } from '../../components/Logo'
import Icon from '../../components/Icon'
import { roleLabel, useAuth } from '../../store/auth'
import { MODE_LABEL } from '../../utils/format'
import { MODES } from './constants'

const MODE_ICON = { OBJECT: 'cube', SPRITE: 'grid', UI: 'layout', ANIMATION: 'film' }

/** 모드 목록: 아이콘 + 이름 + 숫자 단축키(1~4). 방향키로도 옮겨 다닌다 */
function ModeList({ mode, onModeChange, busy, rail }) {
  const items = useRef([])
  const onKey = (e, i) => {
    let next = null
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = (i + 1) % MODES.length
    if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = (i - 1 + MODES.length) % MODES.length
    if (next === null) return
    e.preventDefault()
    onModeChange(MODES[next].key)
    items.current[next]?.focus()
  }
  return (
    <div className={`lp-modes ${rail ? '' : 'lp-idx'}`} role="tablist" aria-label="생성 모드" aria-orientation="vertical" data-guide="modes">
      {MODES.map((m, i) => (
        <button
          key={m.key}
          ref={(el) => (items.current[i] = el)}
          type="button"
          role="tab"
          id={`tab-${m.key}`}
          aria-selected={mode === m.key}
          aria-controls="create-workspace"
          tabIndex={mode === m.key ? 0 : -1}
          className={`lp-mode ${mode === m.key ? 'is-on' : ''}`}
          onClick={() => onModeChange(m.key)}
          onKeyDown={(e) => onKey(e, i)}
          disabled={busy}
          title={rail ? m.label : m.desc}
          aria-label={rail ? m.label : undefined}
        >
          {rail ? (
            <span className="lp-mode-ic" aria-hidden>
              <Icon name={MODE_ICON[m.key]} size={16} />
            </span>
          ) : (
            <>
              <span className="lp-mode-name">{m.label}</span>
              <span className="lp-mode-desc">{m.desc}</span>
            </>
          )}
        </button>
      ))}
    </div>
  )
}

/** "방금 전 · 5분 전 · 3시간 전 · 2일 전 · 12월 1일". short 면 '전'을 뺀다(목록 오른쪽 칸용) */
function ago(iso, short = false) {
  const s = agoText(iso)
  return short ? s.replace(/ 전$/, '') : s
}

function agoText(iso) {
  const t = new Date(iso).getTime()
  if (Number.isNaN(t)) return ''
  const m = Math.floor((Date.now() - t) / 60000)
  if (m < 1) return '방금 전'
  if (m < 60) return `${m}분 전`
  if (m < 60 * 24) return `${Math.floor(m / 60)}시간 전`
  if (m < 60 * 24 * 7) return `${Math.floor(m / 1440)}일 전`
  return new Date(t).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })
}

const STATUS_TEXT = { PENDING: '대기 중', RUNNING: '만드는 중', FAILED: '실패' }

/** 최근에 만든 결과 16개를 글 목록으로: 상태 점 · 설명 · 모드와 시간. 누르면 그 작업을 다시 연다 */
function Recent({ reloadKey, currentId }) {
  const user = useAuth((s) => s.user)
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!user) return undefined
    let alive = true
    generationApi
      .list({ page: 0, size: 16 })
      .then((d) => alive && (setData(d), setError('')))
      .catch((e) => alive && setError(e.message))
    return () => {
      alive = false
    }
  }, [user, reloadKey])

  if (!user) return <p className="lp-empty">로그인하면 만든 결과가 여기에 모여요.</p>
  if (error) return <p className="lp-empty">{error}</p>
  if (!data)
    return (
      <div className="lp-list">
        {[0, 1, 2].map((i) => (
          <span key={i} className="lp-row is-skel">
            <span className="skeleton lp-skel-line" />
          </span>
        ))}
      </div>
    )
  if (data.items.length === 0) return <p className="lp-empty">아직 만든 결과가 없어요. 첫 리소스를 만들어 보세요.</p>
  return (
    <div className="lp-list">
      {data.items.map((g) => (
        <button
          key={g.id}
          type="button"
          className={`lp-row ${g.id === currentId ? 'is-on' : ''}`}
          onClick={() => navigate(`/create?open=${g.id}`)}
          title={`${MODE_LABEL[g.mode]} · ${g.prompt || '스케치만 사용'}`}
        >
          <span className="lp-row-title">{g.prompt || '스케치로 만든 결과'}</span>
          <span className={`lp-row-when s-${g.status}`}>{STATUS_TEXT[g.status] ?? ago(g.createdAt, true)}</span>
        </button>
      ))}
    </div>
  )
}

/** 라이트 · 다크 단추: 왼쪽 해, 오른쪽 달. 동그란 손잡이가 고른 쪽으로 미끄러진다 */
function ThemeSwitch({ theme, onToggle }) {
  const light = theme === 'light'
  return (
    <button type="button" role="switch" aria-checked={!light} aria-label="다크 모드" className={`lp-theme ${light ? 'is-light' : 'is-dark'}`} onClick={onToggle} title={light ? '다크 모드로' : '라이트 모드로'}>
      <span className="lp-theme-knob" aria-hidden />
      {/* 참고 이미지처럼 가는 선 아이콘(Font Awesome 의 해는 톱니처럼 보여서 직접 그린다) */}
      <span className="lp-theme-ic is-sun" aria-hidden>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
        </svg>
      </span>
      <span className="lp-theme-ic is-moon" aria-hidden>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
        </svg>
      </span>
    </button>
  )
}

/** 아래 계정 줄. 누르면 위로 메뉴가 열린다 */
function Account({ user, compact }) {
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
    <div className={`lp-account ${compact ? 'is-compact' : ''}`} ref={ref}>
      {open && (
        <div className="lp-menu" role="menu">
          <Link role="menuitem" to="/create/history" onClick={() => setOpen(false)}>
            <Icon name="folder" size={15} /> 내 작업함
          </Link>
          <Link role="menuitem" to="/mypage" onClick={() => setOpen(false)}>
            <Icon name="user" size={15} /> 마이페이지
          </Link>
          {user.role === 'ADMIN' && (
            <Link role="menuitem" to="/admin" onClick={() => setOpen(false)}>
              <Icon name="star" size={15} /> 관리자
            </Link>
          )}
          <button type="button" role="menuitem" className="is-danger" onClick={() => { logout(); navigate('/') }}>
            <Icon name="logout" size={15} /> 로그아웃
          </button>
        </div>
      )}
      {compact ? (
        <button type="button" className="lp-avatar is-btn" aria-haspopup="menu" aria-expanded={open} aria-label={`${user.nickname} 메뉴`} onClick={() => setOpen((v) => !v)}>
          {user.nickname.slice(0, 1)}
        </button>
      ) : (
        <button type="button" className="lp-me" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          <span className="lp-avatar" aria-hidden>
            {user.nickname.slice(0, 1)}
          </span>
          <span className="lp-me-txt">
            <b>{user.nickname}</b>
            <small>{user.demo ? '데모 계정' : roleLabel(user)}</small>
          </span>
          <Icon name="down" size={14} />
        </button>
      )}
    </div>
  )
}

const DOCK_LABEL = { OBJECT: 'Object', SPRITE: 'Sprite', UI: 'UI/UX', ANIMATION: 'Anim' }

/**
 * 독 모양 왼쪽 패널: 굵은 세로 띠(아이콘 + 아래 작은 이름). 내역은 옆으로 열리는 서랍.
 * 서랍은 스케치판 위에 겹쳐 열리므로 작업대 폭은 그대로다.
 */
function Dock({ theme, onToggleTheme, mode, onModeChange, busy, reloadKey, currentId }) {
  const user = useAuth((s) => s.user)
  const usage = user?.usage
  const [drawer, setDrawer] = useState(false)
  const items = useRef([])
  const onKey = (e, i) => {
    let next = null
    if (e.key === 'ArrowDown') next = (i + 1) % MODES.length
    if (e.key === 'ArrowUp') next = (i - 1 + MODES.length) % MODES.length
    if (next === null) return
    e.preventDefault()
    onModeChange(MODES[next].key)
    items.current[next]?.focus()
  }
  // 서랍이 열려 있을 때 Esc 로 닫기
  useEffect(() => {
    if (!drawer) return undefined
    const onEsc = (e) => e.key === 'Escape' && setDrawer(false)
    window.addEventListener('keydown', onEsc)
    return () => window.removeEventListener('keydown', onEsc)
  }, [drawer])

  return (
    <aside className="lp is-dock" aria-label="모드와 내역">
      <nav className="dk">
        <Link to="/" className="dk-logo" aria-label="히어로팩토리 홈" title="홈">
          H
        </Link>
        <div className="dk-modes" role="tablist" aria-label="생성 모드" aria-orientation="vertical" data-guide="modes">
          {MODES.map((m, i) => (
            <button
              key={m.key}
              ref={(el) => (items.current[i] = el)}
              type="button"
              role="tab"
              id={`tab-${m.key}`}
              aria-selected={mode === m.key}
              aria-controls="create-workspace"
              tabIndex={mode === m.key ? 0 : -1}
              className={`dk-item ${mode === m.key ? 'is-on' : ''}`}
              onClick={() => onModeChange(m.key)}
              onKeyDown={(e) => onKey(e, i)}
              disabled={busy}
              title={`${m.label} · ${i + 1}`}
            >
              <span className="dk-ic" aria-hidden>
                <Icon name={MODE_ICON[m.key]} size={18} />
              </span>
              <span className="dk-label">{DOCK_LABEL[m.key]}</span>
            </button>
          ))}
        </div>
        <span className="dk-sep" aria-hidden />
        <button type="button" className={`dk-item ${drawer ? 'is-open' : ''}`} aria-expanded={drawer} onClick={() => setDrawer((v) => !v)}>
          <span className="dk-ic" aria-hidden>
            <Icon name="clock" size={18} />
          </span>
          <span className="dk-label">내역</span>
        </button>
        <div className="dk-foot">
          <button type="button" className="dk-item" onClick={onToggleTheme} aria-label={theme === 'light' ? '다크 모드로' : '라이트 모드로'}>
            <span className="dk-ic" aria-hidden>
              <Icon name={theme === 'light' ? 'moon' : 'sun'} size={17} />
            </span>
            <span className="dk-label">{theme === 'light' ? '다크' : '라이트'}</span>
          </button>
          {user ? (
            <Account user={user} compact />
          ) : (
            <Link to="/login?next=/create" className="dk-item">
              <span className="dk-ic" aria-hidden>
                <Icon name="user" size={17} />
              </span>
              <span className="dk-label">로그인</span>
            </Link>
          )}
        </div>
      </nav>

      {drawer && (
        <div className="dk-drawer" role="dialog" aria-label="최근 내역">
          <div className="dk-drawer-head">
            <div>
              <strong>최근 내역</strong>
              <span>{!user ? '로그인하면 하루 5회' : usage?.unlimited ? '무제한으로 만들 수 있어요' : `오늘 ${usage?.remaining ?? '-'} / ${usage?.limit ?? '-'}회 남음`}</span>
            </div>
            <button type="button" className="st-iconbtn" onClick={() => setDrawer(false)} aria-label="서랍 닫기">
              <Icon name="close" size={16} />
            </button>
          </div>
          <div className="lp-scroll">
            <Recent reloadKey={reloadKey} currentId={currentId} />
          </div>
          {user && (
            <Link to="/create/history" className="lp-more dk-more">
              내 작업함에서 모두 보기 <Icon name="right" size={12} />
            </Link>
          )}
        </div>
      )}
    </aside>
  )
}

/**
 * 생성 화면 왼쪽 패널: 로고 · 접기 버튼 · 남은 횟수 · [모드 | 내역] 탭 · 계정.
 * 접으면 아이콘만 있는 좁은 띠가 되고, 그 자리만큼 작업대가 넓어진다.
 */
export default function StudioSide(props) {
  if (props.variant === 'dock') return <Dock {...props} />
  return <SidePanel {...props} />
}

function SidePanel({ theme, onToggleTheme, mode, onModeChange, busy, reloadKey, currentId, collapsed, onToggle }) {
  const user = useAuth((s) => s.user)
  const usage = user?.usage
  const empty = usage && !usage.unlimited && usage.remaining === 0

  // 접힌 띠: 아이콘마다 아래에 작은 이름을 달아 무엇인지 바로 보이게
  if (collapsed)
    return (
      <aside className="lp is-rail" aria-label="모드">
        <button type="button" className="dk-item" onClick={onToggle} aria-label="왼쪽 패널 펼치기">
          <span className="dk-ic" aria-hidden>
            <Icon name="sidebar" size={17} />
          </span>
          <span className="dk-label">펼치기</span>
        </button>
        <span className="dk-sep" aria-hidden />
        <div className="dk-modes" role="tablist" aria-label="생성 모드" aria-orientation="vertical" data-guide="modes">
          {MODES.map((m) => (
            <button
              key={m.key}
              type="button"
              role="tab"
              id={`tab-${m.key}`}
              aria-selected={mode === m.key}
              aria-controls="create-workspace"
              className={`dk-item ${mode === m.key ? 'is-on' : ''}`}
              onClick={() => onModeChange(m.key)}
              disabled={busy}
              title={m.desc}
            >
              <span className="dk-ic" aria-hidden>
                <Icon name={MODE_ICON[m.key]} size={17} />
              </span>
              <span className="dk-label">{DOCK_LABEL[m.key]}</span>
            </button>
          ))}
        </div>
        <span className="dk-sep" aria-hidden />
        <button type="button" className="dk-item" onClick={onToggle} aria-label="최근 작업 보기(패널 펼치기)">
          <span className="dk-ic" aria-hidden>
            <Icon name="clock" size={17} />
          </span>
          <span className="dk-label">최근</span>
        </button>
        <div className="dk-foot">
          <button type="button" className="dk-item" onClick={onToggleTheme} aria-label={theme === 'light' ? '다크 모드로' : '라이트 모드로'}>
            <span className="dk-ic" aria-hidden>
              <Icon name={theme === 'light' ? 'moon' : 'sun'} size={17} />
            </span>
            <span className="dk-label">{theme === 'light' ? '다크로' : '라이트로'}</span>
          </button>
          {user && <Account user={user} compact />}
        </div>
      </aside>
    )

  // 펼친 패널: 탭 없이 위에서 아래로 [만들 것] → [최근 작업]
  return (
    <aside className="lp" aria-label="모드와 최근 작업">
      <div className="lp-top">
        <Link to="/" className="lp-logo" aria-label="히어로팩토리 홈">
          <img src={LOGO_SRC} alt="히어로팩토리" />
        </Link>
        <button type="button" className="st-iconbtn" onClick={onToggle} aria-label="왼쪽 패널 접기" title="접기">
          <Icon name="sidebar" size={17} />
        </button>
      </div>

      <div className="lp-scroll">
        <h3 className="lp-sec">만들기</h3>
        <ModeList mode={mode} onModeChange={onModeChange} busy={busy} />

        <div className="lp-sec-row">
          <h3 className="lp-sec">최근</h3>
          {user && (
            <Link to="/create/history" className="lp-more">
              모두 보기 <Icon name="right" size={11} />
            </Link>
          )}
        </div>
        <Recent reloadKey={reloadKey} currentId={currentId} />
      </div>

      <div className="lp-foot">
        <div className="lp-foot-row">
          <span className={`lp-usage ${empty ? 'is-empty' : ''}`}>
            {!user ? '로그인하면 하루 5회' : usage?.unlimited ? '생성 무제한' : `오늘 ${usage?.remaining ?? '-'} / ${usage?.limit ?? '-'}회 남음`}
          </span>
          <ThemeSwitch theme={theme} onToggle={onToggleTheme} />
        </div>
        {user ? (
          <Account user={user} />
        ) : (
          <div className="lp-auth">
            <Link to="/login?next=/create" className="st-btn">
              로그인
            </Link>
            <Link to="/signup" className="st-btn is-primary">
              회원가입
            </Link>
          </div>
        )}
      </div>
    </aside>
  )
}
