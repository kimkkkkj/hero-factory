import { useRef } from 'react'
import { createPortal } from 'react-dom'
import useFocusTrap from '../../hooks/useFocusTrap'

/**
 * 생성 화면의 가운데 안내창(카카오 알림창 모양): 제목 · 설명 몇 줄 · 아래 꽉 찬 단추(하나 또는 반반).
 * 설명은 문장마다 한 줄로 끊어 넘겨서 어색한 데서 줄이 바뀌지 않게 한다.
 * actions: [{ label, onClick, primary }] · icon: 제목 위 그림 · children: 설명 아래 덧붙이는 칸
 */
export default function Notice({ open, title, lines = [], actions, onClose, icon, children }) {
  const ref = useRef(null)
  useFocusTrap(open, ref, onClose)
  const host = typeof document !== 'undefined' && document.querySelector('.studio')
  if (!open || !host) return null
  return createPortal(
    <div className="cd-backdrop is-notice" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} className="st-notice" role="alertdialog" aria-modal="true" aria-labelledby="st-notice-title" aria-describedby="st-notice-desc">
        <div className="st-notice-body">
          {icon && (
            <div className="st-notice-icon" aria-hidden>
              {icon}
            </div>
          )}
          <h2 id="st-notice-title">{title}</h2>
          <div id="st-notice-desc" className="st-notice-desc">
            {lines.map((l) => (
              <p key={l}>{l}</p>
            ))}
          </div>
          {children}
        </div>
        <div className={`st-notice-btns ${actions.length > 1 ? 'is-two' : ''}`}>
          {actions.map((a, i) => (
            <button key={a.label} type="button" className={a.primary ? 'is-primary' : ''} onClick={a.onClick} data-autofocus={i === actions.length - 1 || undefined}>
              {a.label}
            </button>
          ))}
        </div>
      </div>
    </div>,
    host,
  )
}
