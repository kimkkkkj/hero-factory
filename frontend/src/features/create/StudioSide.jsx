import { useEffect, useRef, useState } from 'react'
import SlidePill from './SlidePill'
import { createPortal } from 'react-dom'
import useFocusTrap from '../../hooks/useFocusTrap'
import { Link, useNavigate } from 'react-router-dom'
import { generationApi } from '../../api'
import { LOGO_SRC } from '../../components/Logo'
import Icon from '../../components/Icon'
import AvatarFace from '../../components/Avatar'
import NotificationBell from '../../components/NotificationBell'
import { roleLabel, useAuth } from '../../store/auth'
import { toast } from '../../store/ui'
import { MODE_LABEL } from '../../utils/format'
import { MODES } from './constants'
import { STATUS_TEXT, ago, sketchTitle } from './workItem'
import LineIcon from './LineIcon'

// 아직 끝나지 않은 생성(대기 · 만드는 중)
const WORKING = new Set(['QUEUED', 'PENDING', 'RUNNING'])

/** 모드 아이콘: 가는 선으로 직접 그린 것(테마 토글 · 접기 아이콘과 같은 선 굵기) */
const MODE_PATHS = {
  // 캐릭터·오브젝트: 모서리가 둥근 입체 정육면체(세 면이 보이는 상자). 다른 아이콘보다 살짝(1px쯤) 크게 그린다
  OBJECT: (
    <>
      <path d="M13.31 3.74 18.69 6.77Q20 7.5 20 9v6Q20 16.5 18.69 17.24L13.31 20.27Q12 21 10.69 20.27L5.31 17.24Q4 16.5 4 15V9Q4 7.5 5.31 6.77L10.69 3.74Q12 3 13.31 3.74z" />
      <path d="M4.5 7.8 12 12l7.5-4.2M12 12v8.6" />
    </>
  ),
  // 스프라이트 시트: 3 × 3 칸으로 나뉜 한 장
  SPRITE: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="3.5" />
      <path d="M9.2 3.5v17M14.8 3.5v17M3.5 9.2h17M3.5 14.8h17" />
    </>
  ),
  // 게임 UI: 게임 패드(십자 키 + 버튼 둘)
  UI: (
    <>
      <path d="M7 7.5h10a4.5 4.5 0 0 1 4.4 5.4l-.9 4.4a2.3 2.3 0 0 1-3.9 1.1L14.5 16h-5l-2.1 2.4a2.3 2.3 0 0 1-3.9-1.1l-.9-4.4A4.5 4.5 0 0 1 7 7.5z" />
      <path d="M8 10.4v3.2M6.4 12h3.2" />
      <circle cx="15.6" cy="11" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="17.6" cy="13" r="0.9" fill="currentColor" stroke="none" />
    </>
  ),
  // 애니메이션: 필름 한 토막(가운데 장면 칸 + 양옆 구멍 줄)
  ANIMATION: (
    <>
      <rect x="4" y="3.5" width="16" height="17" rx="2.6" />
      <path d="M8 3.5v17M16 3.5v17" />
      <path d="M4 8h4M4 12h4M4 16h4M16 8h4M16 12h4M16 16h4" />
    </>
  ),
}

/** 목록에서 이름 옆에 붙는 짧은 한국어 이름(한 줄에 들어가도록) */
const MODE_KO = { OBJECT: '캐릭터·오브젝트', SPRITE: '스프라이트 시트', UI: '게임 UI', ANIMATION: '애니메이션' }

export function ModeIcon({ mode, size = 18 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {MODE_PATHS[mode]}
    </svg>
  )
}

/** 모드 목록: 아이콘 + 이름 + 숫자 단축키(1~4). 방향키로도 옮겨 다닌다 */
function ModeList({ mode, onModeChange, busy, rail }) {
  const items = useRef([])
  // 이 목록에서 직접 고른 모드. 다른 곳(최근 목록에서 결과 열기 등)에서 모드가 바뀌면 바탕이 미끄러지지 않고 바로 옮겨 간다
  const [picked, setPicked] = useState(mode)
  const pick = (key) => {
    setPicked(key)
    onModeChange(key)
  }
  const onKey = (e, i) => {
    let next = null
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = (i + 1) % MODES.length
    if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = (i - 1 + MODES.length) % MODES.length
    if (next === null) return
    e.preventDefault()
    pick(MODES[next].key)
    items.current[next]?.focus()
  }
  return (
    <div className={`lp-modes has-pill ${rail ? '' : 'lp-idx'}`} role="tablist" aria-label="생성 모드" aria-orientation="vertical">
      <SlidePill watch={`${mode}-${rail}`} jump={picked !== mode} />
      {MODES.map((m, i) => (
        <button
          key={m.key}
          ref={(el) => (items.current[i] = el)}
          type="button"
          role="tab"
          id={`tab-${m.key}`}
          aria-selected={mode === m.key}
          aria-controls="create-workspace"
          tabIndex={mode === m.key || (!MODES.some((x) => x.key === mode) && i === 0) ? 0 : -1}
          className={`lp-mode ${mode === m.key ? 'is-on' : ''}`}
          onClick={() => pick(m.key)}
          onKeyDown={(e) => onKey(e, i)}
          disabled={busy}
          title={rail ? m.label : m.desc}
          aria-label={rail ? m.label : undefined}
        >
          <span className="lp-mode-ic" aria-hidden>
            <ModeIcon mode={m.key} />
          </span>
          {!rail && (
            <span className="lp-mode-name">
              {m.label}
              <small>{MODE_KO[m.key]}</small>
            </span>
          )}
        </button>
      ))}
    </div>
  )
}

/** 접힌 띠의 모드 아이콘. 펼친 목록처럼 고른 칸 바탕이 미끄러진다(직접 누를 때만) */
function RailModes({ mode, onModeChange, busy }) {
  const [picked, setPicked] = useState(mode)
  return (
    <div className="rl-modes has-pill" role="tablist" aria-label="생성 모드" aria-orientation="vertical">
      <SlidePill watch={mode} jump={picked !== mode} />
      {MODES.map((m) => (
        <button
          key={m.key}
          type="button"
          role="tab"
          id={`tab-${m.key}`}
          aria-selected={mode === m.key}
          aria-controls="create-workspace"
          aria-label={m.label}
          className={`rl-btn ${mode === m.key ? 'is-on' : ''}`}
          onClick={() => {
            setPicked(m.key)
            onModeChange(m.key)
          }}
          disabled={busy}
          data-tip={m.label}
        >
          <ModeIcon mode={m.key} size={19} />
        </button>
      ))}
    </div>
  )
}

/**
 * 지우기 확인 창: 스케치판 한가운데 뜬다. 무엇을 지우는지(설명) 보여 주고 '되돌릴 수 없다'를 알린다.
 * 생성 화면의 색(라이트 · 다크)을 그대로 쓰도록 .studio 안에 띄운다.
 */
/** title · label 을 주면 여러 개를 지울 때도 쓴다(label: 무엇을 지우는지 한 줄) */
export function ConfirmDelete({ item, busy, onCancel, onConfirm, title = '이 결과를 지울까요?', label }) {
  const ref = useRef(null)
  useFocusTrap(!!item, ref, busy ? undefined : onCancel)
  const host = typeof document !== 'undefined' ? document.querySelector('.studio') : null
  if (!item || !host) return null
  return createPortal(
    <div className="cd-backdrop" onMouseDown={(e) => e.target === e.currentTarget && !busy && onCancel()}>
      <div ref={ref} className="cd" role="alertdialog" aria-modal="true" aria-labelledby="cd-title" aria-describedby="cd-desc">
        <h2 id="cd-title">{title}</h2>
        <p className="cd-item" title={label ?? item.prompt ?? ''}>
          {label ?? (item.prompt || sketchTitle(item))}
        </p>
        <p id="cd-desc" className="cd-desc">
          지운 결과는 되돌릴 수 없어요. 공유 링크도 더 이상 열리지 않아요.
        </p>
        <div className="cd-actions">
          <button type="button" className="cd-btn" onClick={onCancel} disabled={busy}>
            취소
          </button>
          <button type="button" className="cd-btn is-danger" onClick={onConfirm} disabled={busy} data-autofocus>
            {!busy && <LineIcon name="trash" size={15} stroke={2} />}
            {busy ? '지우는 중…' : '지우기'}
          </button>
        </div>
      </div>
    </div>,
    host,
  )
}

/** 왼쪽에는 최근 10개만. 더 있으면 목록 끝에 'N개 더 보기'(작업함으로) 한 줄 */
const RECENT_MAX = 10

function Recent({ reloadKey, currentId, onDeleted }) {
  const user = useAuth((s) => s.user)
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  // 지우기: 휴지통을 누르면 가운데에 확인 창이 뜨고, 거기서 한 번 더 눌러야 지운다
  const [asking, setAsking] = useState(null)
  const [removing, setRemoving] = useState(null)
  const remove = async (id) => {
    setRemoving(id)
    try {
      await generationApi.remove(id)
      setData((d) => ({ ...d, items: d.items.filter((x) => x.id !== id) }))
      onDeleted?.(id)
    } catch (e) {
      toast(e.message || '지우지 못했어요.', 'error')
    } finally {
      setRemoving(null)
      setAsking(null)
    }
  }

  useEffect(() => {
    if (!user) return undefined
    let alive = true
    generationApi
      .list({ page: 0, size: RECENT_MAX })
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
    <div className="lp-list has-pill">
      <SlidePill watch={`${currentId}-${data.items.length}`} />
      {data.items.map((g) => (
        <div key={g.id} className={`lp-row ${g.id === currentId ? 'is-on' : ''}`}>
          <button type="button" className="lp-row-main" onClick={() => navigate(`/create?open=${g.id}`)} title={`${MODE_LABEL[g.mode]} · ${g.prompt || '스케치만 사용'}`}>
            <span className="lp-row-title">{g.prompt || sketchTitle(g, false)}</span>
            {WORKING.has(g.status) ? (
              // 만드는 중: 글자 대신 핑크 고리가 돈다
              <span className="lp-row-spin" role="status" aria-label="만드는 중" />
            ) : (
              <span className={`lp-row-when s-${g.status}`}>{STATUS_TEXT[g.status] ?? ago(g.createdAt, true)}</span>
            )}
          </button>
          {/* 마우스를 올리면 시간 자리에 휴지통이 나타난다 */}
          <button type="button" className="lp-row-del" onClick={() => setAsking(g.id)} aria-label="이 결과 지우기" title="지우기">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M10 3.8h4M4.5 7h15M6.8 7v11a2.5 2.5 0 0 0 2.5 2.5h5.4a2.5 2.5 0 0 0 2.5-2.5V7" />
            </svg>
          </button>
        </div>
      ))}
      {data.totalElements > RECENT_MAX && (
        <Link to="/create/history" className="lp-recent-more">
          {data.totalElements - RECENT_MAX}개 더 보기
          <Icon name="right" size={11} />
        </Link>
      )}
      <ConfirmDelete item={data.items.find((x) => x.id === asking)} busy={removing !== null} onCancel={() => setAsking(null)} onConfirm={() => remove(asking)} />
    </div>
  )
}

/** 라이트 · 다크 단추: 왼쪽 해, 오른쪽 달. 동그란 손잡이가 고른 쪽으로 미끄러진다 */
function ThemeSwitch({ theme, onToggle }) {
  const light = theme === 'light'
  return (
    <button
      type="button"
      role="switch"
      aria-checked={!light}
      aria-label="다크 모드"
      className={`lp-theme ${light ? 'is-light' : 'is-dark'}`}
      onClick={onToggle}
      title={light ? '다크 모드로' : '라이트 모드로'}
    >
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
function Account({ user, compact, here }) {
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
          <Link role="menuitem" to="/mypage" onClick={() => setOpen(false)} aria-current={here ? 'page' : undefined}>
            <Icon name="user" size={15} /> 마이페이지
          </Link>
          {user.role === 'ADMIN' && (
            <Link role="menuitem" to="/admin" onClick={() => setOpen(false)}>
              <Icon name="star" size={15} /> 관리자
            </Link>
          )}
          <button
            type="button"
            role="menuitem"
            className="is-danger"
            onClick={() => {
              logout()
              navigate('/')
            }}
          >
            <Icon name="logout" size={15} /> 로그아웃
          </button>
        </div>
      )}
      {compact ? (
        <button type="button" className={`lp-avatar is-btn ${here ? 'is-here' : ''}`} aria-haspopup="menu" aria-expanded={open} aria-label={`${user.nickname} 메뉴`} onClick={() => setOpen((v) => !v)}>
          <AvatarFace user={user} />
        </button>
      ) : (
        <button type="button" className={`lp-me ${here ? 'is-here' : ''}`} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          <span className="lp-avatar" aria-hidden>
            <AvatarFace user={user} />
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

/** 패널 접기 · 펼치기 아이콘: 둥근 네모 안에 왼쪽 칸 선(가는 선). open 이면 왼쪽 칸이 채워진다 */
function SidebarIcon({ open }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden>
      <rect x="3" y="4.5" width="18" height="15" rx="3.5" />
      <path d="M9.5 4.5v15" />
      {open && <rect x="5" y="7" width="2.6" height="10" rx="1" fill="currentColor" stroke="none" opacity="0.55" />}
    </svg>
  )
}

/**
 * 생성 화면 왼쪽 패널: 로고 · 접기 버튼 · 남은 횟수 · [모드 | 내역] 탭 · 계정.
 * 접으면 아이콘만 있는 좁은 띠가 되고, 그 자리만큼 작업대가 넓어진다.
 */
export default function StudioSide({ theme, onToggleTheme, mode, onModeChange, busy, reloadKey, currentId, collapsed, onToggle, onDeleted, place }) {
  // place === 'work': 작업함 화면. 최근 목록 대신 '작업함' 줄을 고른 상태로 보여 준다
  const atWork = place === 'work'
  // place === 'my': 마이페이지. 아래 계정 줄을 고른 상태로 보여 준다
  const atMy = place === 'my'
  const user = useAuth((s) => s.user)
  const usage = user?.usage
  const empty = usage && !usage.unlimited && usage.remaining === 0

  // 접힌 띠: 펼치기 · 모드 아이콘 · 최근 · 계정만. 마우스를 올리면 오른쪽에 이름이 뜬다
  if (collapsed)
    return (
      <aside className="lp is-rail" aria-label="모드">
        <button type="button" className="rl-btn" onClick={onToggle} aria-label="왼쪽 패널 펼치기" data-tip="펼치기">
          <SidebarIcon />
        </button>
        <RailModes mode={mode} onModeChange={onModeChange} busy={busy} />
        {atWork ? (
          <Link to="/create/history" className="rl-btn is-on" aria-label="작업함" aria-current="page" data-tip="작업함">
            <LineIcon name="folder" size={19} stroke={2} />
          </Link>
        ) : (
          <button type="button" className="rl-btn" onClick={onToggle} aria-label="최근 작업 보기(패널 펼치기)" data-tip="최근 작업">
            <Icon name="clock" size={17} />
          </button>
        )}
        <div className="rl-foot">
          {user && <NotificationBell placement="up" />}
          {user && <Account user={user} compact here={atMy} />}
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
          <SidebarIcon open />
        </button>
      </div>

      <div className="lp-scroll">
        <ModeList mode={mode} onModeChange={onModeChange} busy={busy} />

        <div className="lp-sec-row">
          <h3 className="lp-sec">최근</h3>
          {user && (
            <Link to="/create/history" className={`lp-more ${atWork ? 'is-on' : ''}`} title="내 작업함에서 전부 보기" aria-current={atWork ? 'page' : undefined}>
              작업함 <Icon name="right" size={11} />
            </Link>
          )}
        </div>
        {/* 스크롤은 최근 목록에만: 모드 · 제목 줄은 제자리에 둔다 */}
        <div className="lp-recent">
          <Recent reloadKey={reloadKey} currentId={currentId} onDeleted={onDeleted} />
        </div>
      </div>

      <div className="lp-foot">
        <div className="lp-foot-row">
          <span className={`lp-usage ${empty ? 'is-empty' : ''}`}>
            {!user ? '로그인하면 하루 5회' : usage?.unlimited ? '생성 무제한' : `오늘 ${usage?.remaining ?? '-'} / ${usage?.limit ?? '-'}회 남음`}
          </span>
          <ThemeSwitch theme={theme} onToggle={onToggleTheme} />
        </div>
        {user ? (
          <div className="lp-me-row">
            <Account user={user} here={atMy} />
            <NotificationBell placement="up" />
          </div>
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
