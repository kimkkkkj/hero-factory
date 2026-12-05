import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { notificationApi } from '../api'
import { useAuth } from '../store/auth'
import { fmtDateTime } from '../utils/format'
import './bell.css'

/** 생성 완료·승인·답변 알림. 30초마다, 그리고 'hf:notify' 이벤트가 오면 새로고침. */
export default function NotificationBell({ tone = 'dark' }) {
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
    <div className={`bell bell-${tone}`} ref={ref}>
      <button type="button" className="icon-btn bell-btn" aria-label={`알림 ${data.unread}개`} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        {/* 직접 그린 선 종: 둥근 몸통 + 넓게 퍼진 밑단 + 아래 작은 추 */}
        <svg className="bell-ic" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M6.2 15.8V11a5.8 5.8 0 0 1 11.6 0v4.8l1.6 2H4.6z" />
          <path d="M10 20.6a2.2 2.2 0 0 0 4 0" />
        </svg>
        {data.unread > 0 && <span className="bell-dot">{data.unread > 9 ? '9+' : data.unread}</span>}
      </button>
      {open && (
        <div className="bell-panel" role="menu">
          <div className="bell-head">
            <strong>알림</strong>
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
                  <button type="button" role="menuitem" className={`bell-item ${n.read ? '' : 'unread'}`} onClick={() => openItem(n)}>
                    <span className="bell-msg">{n.message}</span>
                    <span className="bell-time">{fmtDateTime(n.createdAt)}</span>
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
