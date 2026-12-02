import { useId, useRef } from 'react'
import useFocusTrap from '../hooks/useFocusTrap'
import { createPortal } from 'react-dom'
import Icon from './Icon'
import './modal.css'


export default function Modal({ open, onClose, title, children, footer, tone = 'light', size = 'md', className = '', hideClose }) {
  const ref = useRef(null)
  const titleId = useId()
  useFocusTrap(open, ref, onClose)
  if (!open) return null
  return createPortal(
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div ref={ref} className={`modal modal-${tone} modal-${size} ${className}`} role="dialog" aria-modal="true" aria-labelledby={titleId}>
        {title && (
          <div className="modal-head">
            <h2 id={titleId} className="modal-title">
              {title}
            </h2>
            {!hideClose && (
              <button type="button" className="icon-btn modal-x" onClick={onClose} aria-label="닫기">
                <Icon name="close" />
              </button>
            )}
          </div>
        )}
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}

/** 원본 시안의 검증 모달: 빨간 상단(⚠) + "알림" + 메시지 + 빨간 닫기 버튼. */
export function AlertModal({ open, onClose, title = '알림', message, actions }) {
  const ref = useRef(null)
  const titleId = useId()
  useFocusTrap(open, ref, onClose)
  if (!open) return null
  return createPortal(
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div ref={ref} className="alert-modal" role="alertdialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="alert-top">
          <span className="alert-icon">
            <Icon name="alert" size={30} stroke={2} />
          </span>
        </div>
        <div className="alert-body">
          <h2 id={titleId}>{title}</h2>
          <p>{message}</p>
        </div>
        <div className="alert-actions">
          {actions}
          <button type="button" className="btn btn-danger btn-block" onClick={onClose} data-autofocus>
            닫기
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
