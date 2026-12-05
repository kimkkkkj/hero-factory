import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { notificationApi } from '../api'
import { useAuth } from '../store/auth'
import { fmtDate } from '../utils/format'
import Icon from './Icon'
import './bell.css'

/** 알림 시각: 방금 · N분 전 · N시간 전 · N일 전, 일주일이 넘으면 날짜 */
function ago(iso) {
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000)
  if (m < 1) return '방금'
  if (m < 60) return `${m}분 전`
  if (m < 60 * 24) return `${Math.floor(m / 60)}시간 전`
  if (m < 60 * 24 * 7) return `${Math.floor(m / 1440)}일 전`
  return fmtDate(iso)
}

/**
 * 생성 완료·승인·답변 알림. 30초마다, 그리고 'hf:notify' 이벤트가 오면 새로고침.
 * placement: 'down'(단추 아래 오른쪽 정렬) · 'up'(단추 위 왼쪽 정렬, 화면 왼쪽 아래에 둘 때)
 * 안 읽은 알림은 단추에 작은 점으로만 알리고, 개수는 창 제목 옆에 쓴다.
 */
export default function NotificationBell({ tone = 'dark', placement = 'down' }) {
  const token = useAuth((s) => s.token)
  const [open, setOpen] = useState(false)
  const [data, setData] = useState({ items: [], unread: 0 })
  const ref = useRef(null)
  const navigate = useNavigate()

  const load = useCallback(async () => {
    if (!useAuth.getState().token) return
    try {
      setData(await notificationApi.list())
    } catch {
      /* 알림은 실패해도 화면을 막지 않는다 */
    }
  }, [])

  useEffect(() => {
    if (!token) return undefined
    load()
    const t = setInterval(load, 30000)
    window.addEventListener('hf:notify', load)
    return () => {
      clearInterval(t)
      window.removeEventListener('hf:notify', load)
    }
  }, [token, load])

  useEffect(() => {
    if (!open) return undefined
    const onDoc = (e) => !ref.current?.contains(e.target) && setOpen(false)
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (!token) return null

  const openItem = async (n) => {
    setOpen(false)
    if (!n.read) {
      await notificationApi.read(n.id).catch(() => {})
      load()
    }
    if (n.link) navigate(n.link)
  }

  return (
    <div className={`bell bell-${tone} bell-${placement}`} ref={ref}>
      <button type="button" className="icon-btn bell-btn" aria-label={`알림 ${data.unread}개`} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <Icon name="bell" />
        {data.unread > 0 && <span className="bell-dot" aria-hidden />}
      </button>
      {open && (
        <div className="bell-panel" role="menu">
          <div className="bell-head">
            <strong>
              알림{data.unread > 0 && <span className="bell-count">{data.unread > 99 ? '99+' : data.unread}</span>}
            </strong>
            {data.unread > 0 && (
              <button type="button" className="bell-readall" onClick={async () => { await notificationApi.readAll(); load() }}>
                모두 읽음
              </button>
            )}
          </div>
          {data.items.length === 0 ? (
            <p className="bell-empty">새 알림이 없어요.</p>
          ) : (
            <ul>
              {data.items.map((n) => (
                <li key={n.id}>
                  <button type="button" role="menuitem" className={`bell-item ${n.read ? '' : 'unread'} ${n.type === 'GENERATION_FAILED' ? 'is-fail' : ''}`} onClick={() => openItem(n)}>
                    <span className="bell-mark" aria-hidden />
                    <span className="bell-body">
                      <span className="bell-msg">{n.message}</span>
                      <span className="bell-time">{ago(n.createdAt)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
