import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Icon from '../../../components/Icon'
import useFocusTrap from '../../../hooks/useFocusTrap'
import { GUIDE_STEPS } from '../constants'
import './guide.css'

const PAD = 8

/**
 * 단계형 사용자 가이드: 화면을 어둡게 하고 영역 하나만 분홍 테두리로 강조한다.
 * 상단 배지, 말풍선, 건너뛰기, X 닫기, 좌우 화살표, 점 인디케이터. ←/→ 키와 ESC 지원.
 */
export default function Guide({ open, onClose }) {
  const [step, setStep] = useState(0)
  const [rect, setRect] = useState(null)
  const [vw, setVw] = useState(() => window.innerWidth)
  const ref = useRef(null)
  const current = GUIDE_STEPS[step]
  const last = step === GUIDE_STEPS.length - 1

  const finish = useCallback(() => {
    setStep(0)
    onClose(true)
  }, [onClose])
  const skip = useCallback(() => {
    setStep(0)
    onClose(true)
  }, [onClose])
  useFocusTrap(open, ref, skip)

  const measure = useCallback(() => {
    const el = document.querySelector(`[data-guide="${GUIDE_STEPS[step].target}"]`)
    setVw(window.innerWidth)
    if (!el || el.offsetParent === null) {
      setRect(null)
      return
    }
    const r = el.getBoundingClientRect()
    setRect({ top: r.top - PAD, left: r.left - PAD, width: r.width + PAD * 2, height: r.height + PAD * 2 })
  }, [step])

  useLayoutEffect(() => {
    if (!open) return undefined
    const el = document.querySelector(`[data-guide="${GUIDE_STEPS[step].target}"]`)
    el?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    measure()
    const t = setTimeout(measure, 350)
    // 레이아웃이 자리 잡으면서 대상 크기가 바뀌어도 강조 테두리가 따라가게 한다
    const ro = el ? new ResizeObserver(measure) : null
    ro?.observe(el)
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', measure, true)
    return () => {
      clearTimeout(t)
      ro?.disconnect()
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', measure, true)
    }
  }, [open, step, measure])

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key === 'ArrowRight') setStep((s) => Math.min(GUIDE_STEPS.length - 1, s + 1))
      if (e.key === 'ArrowLeft') setStep((s) => Math.max(0, s - 1))
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  if (!open) return null

  const mobile = vw < 768
  let bubbleStyle = {}
  if (!mobile && rect) {
    const bw = 340
    const below = rect.top + rect.height + 16
    const spaceBelow = window.innerHeight - below
    const left = Math.min(Math.max(16, rect.left + rect.width / 2 - bw / 2), window.innerWidth - bw - 16)
    bubbleStyle = spaceBelow > 230 ? { top: below, left } : { top: Math.max(80, rect.top - 16), left, transform: 'translateY(-100%)' }
    if (rect.height > window.innerHeight * 0.6) {
      // 아주 큰 영역은 옆에 붙인다
      const side = rect.left + rect.width + 16 + bw < window.innerWidth ? rect.left + rect.width + 16 : Math.max(16, rect.left - bw - 16)
      bubbleStyle = { top: Math.max(90, Math.min(rect.top + 40, window.innerHeight - 260)), left: side }
    }
  }

  return createPortal(
    <div className="guide-root" ref={ref} role="dialog" aria-modal="true" aria-labelledby="guide-title" aria-describedby="guide-text">
      {rect ? <div className="guide-hole" style={rect} aria-hidden /> : <div className="guide-dim" aria-hidden />}
      <div className="guide-badge">
        <Icon name="sparkle" size={14} fill="currentColor" stroke={0} /> 히어로 팩토리 사용법에 대해 알려드릴게요!
      </div>
      <div className="guide-top-actions">
        <button type="button" className="guide-skip" onClick={skip}>
          건너뛰기
        </button>
        <button type="button" className="guide-close" onClick={skip} aria-label="가이드 닫기">
          <Icon name="close" />
        </button>
      </div>
      <div className={`guide-bubble ${mobile || !rect ? 'docked' : ''}`} style={bubbleStyle}>
        <p className="guide-kicker">쉽게 사용하기 위한 사용자 가이드</p>
        <h2 id="guide-title">
          <span>STEP {step + 1}</span> {current.title}
        </h2>
        <p id="guide-text" className="guide-text">
          {current.text}
        </p>
        <div className="guide-nav">
          <button type="button" className="guide-arrow" onClick={() => setStep((s) => s - 1)} disabled={step === 0} aria-label="이전 단계">
            <Icon name="left" />
          </button>
          <div className="guide-dots" role="tablist" aria-label="가이드 단계">
            {GUIDE_STEPS.map((s, i) => (
              <button
                key={s.target}
                type="button"
                role="tab"
                aria-selected={i === step}
                aria-label={`${i + 1}단계 ${s.title}`}
                className={`guide-dot ${i === step ? 'active' : ''}`}
                onClick={() => setStep(i)}
              />
            ))}
          </div>
          {last ? (
            <button type="button" className="guide-done" onClick={finish} data-autofocus>
              시작하기
            </button>
          ) : (
            <button type="button" className="guide-arrow next" onClick={() => setStep((s) => s + 1)} aria-label="다음 단계" data-autofocus>
              <Icon name="right" />
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}
