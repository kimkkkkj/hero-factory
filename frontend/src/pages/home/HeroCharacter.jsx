import { useEffect, useRef, useState } from 'react'

const VB = { w: 420, h: 470 }
const EYES = [
  { cx: 168, cy: 206 },
  { cx: 252, cy: 206 },
]
const MAX = 15

/**
 * 원본 홈의 핵심 인터랙션: 캐릭터 눈동자가 마우스를 따라온다.
 * 원본 일러스트는 출처가 불분명해 직접 그린 SVG 캐릭터로 대체했다.
 * 모바일(터치)에서는 기기 기울기를 쓰고, 기울기를 못 쓰면 눈동자가 스스로 두리번거린다.
 */
export default function HeroCharacter() {
  const svgRef = useRef(null)
  const [look, setLook] = useState({ x: 0, y: 0 })
  const [tiltAsk, setTiltAsk] = useState(false)
  const frame = useRef(0)

  useEffect(() => {
    const coarse = window.matchMedia('(pointer: coarse)').matches
    let lastMove = 0
    let wander = null

    const aim = (clientX, clientY) => {
      const svg = svgRef.current
      if (!svg) return
      const r = svg.getBoundingClientRect()
      const px = ((clientX - r.left) * VB.w) / r.width
      const py = ((clientY - r.top) * VB.h) / r.height
      const mid = { x: (EYES[0].cx + EYES[1].cx) / 2, y: EYES[0].cy }
      const dx = px - mid.x
      const dy = py - mid.y
      const dist = Math.hypot(dx, dy) || 1
      const k = Math.min(MAX, dist / 8) / dist
      cancelAnimationFrame(frame.current)
      frame.current = requestAnimationFrame(() => setLook({ x: dx * k, y: dy * k }))
    }

    const onMove = (e) => {
      lastMove = Date.now()
      aim(e.clientX, e.clientY)
    }

    const onOrient = (e) => {
      if (e.gamma == null) return
      lastMove = Date.now()
      const x = Math.max(-1, Math.min(1, e.gamma / 30)) * MAX
      const y = Math.max(-1, Math.min(1, (e.beta - 45) / 30)) * MAX
      setLook({ x, y })
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    if (coarse) {
      window.addEventListener('deviceorientation', onOrient)
      if (typeof window.DeviceOrientationEvent?.requestPermission === 'function') setTiltAsk(true)
    }
    // 입력이 없으면(모바일·키보드 사용자) 스스로 두리번거린다
    wander = setInterval(() => {
      if (Date.now() - lastMove < 2500) return
      const a = Math.random() * Math.PI * 2
      const d = Math.random() * MAX
      setLook({ x: Math.cos(a) * d, y: Math.sin(a) * d * 0.7 })
    }, 1600)

    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('deviceorientation', onOrient)
      clearInterval(wander)
      cancelAnimationFrame(frame.current)
    }
  }, [])

  const askTilt = async () => {
    try {
      await window.DeviceOrientationEvent.requestPermission()
    } finally {
      setTiltAsk(false)
    }
  }

  const pupil = { transform: `translate(${look.x}px, ${look.y}px)` }

  return (
    <div className="hero-character">
      <svg ref={svgRef} viewBox={`0 0 ${VB.w} ${VB.h}`} role="img" aria-label="눈동자가 마우스를 따라오는 히어로 캐릭터">
        <defs>
          <linearGradient id="hc-cape" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#111" />
            <stop offset="1" stopColor="#000" />
          </linearGradient>
          <linearGradient id="hc-helmet" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="1" stopColor="#dfe6ff" />
          </linearGradient>
        </defs>
        {/* 망토 */}
        <path d="M110 300 Q60 420 90 460 L330 460 Q360 420 310 300 Z" fill="url(#hc-cape)" />
        {/* 몸 */}
        <rect x="140" y="300" width="140" height="150" rx="40" fill="#fff" stroke="#000" strokeWidth="6" />
        <path d="M150 360 H270" stroke="#000" strokeWidth="6" />
        <rect x="186" y="330" width="48" height="60" rx="8" fill="#0066FF" stroke="#000" strokeWidth="6" />
        <path d="M200 350 h20 M200 362 h20 M200 374 h20" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
        {/* 팔 + 연필 */}
        <path d="M282 330 Q335 320 350 270" fill="none" stroke="#000" strokeWidth="22" strokeLinecap="round" />
        <path d="M282 330 Q335 320 350 270" fill="none" stroke="#fff" strokeWidth="10" strokeLinecap="round" />
        <g transform="rotate(-28 360 240)">
          <rect x="348" y="170" width="26" height="90" rx="4" fill="#FFC83D" stroke="#000" strokeWidth="5" />
          <path d="M348 170 L361 140 L374 170 Z" fill="#fff" stroke="#000" strokeWidth="5" strokeLinejoin="round" />
          <path d="M356 152 L361 140 L366 152 Z" fill="#000" />
          <rect x="348" y="250" width="26" height="14" fill="#F55758" stroke="#000" strokeWidth="5" />
        </g>
        <path d="M138 330 Q95 345 92 392" fill="none" stroke="#000" strokeWidth="22" strokeLinecap="round" />
        <path d="M138 330 Q95 345 92 392" fill="none" stroke="#fff" strokeWidth="10" strokeLinecap="round" />
        {/* 머리 */}
        <rect x="88" y="96" width="244" height="214" rx="96" fill="url(#hc-helmet)" stroke="#000" strokeWidth="7" />
        {/* 헬멧 ≡ 장식 */}
        <path d="M184 74 h52 M184 88 h52 M184 102 h52" stroke="#0066FF" strokeWidth="9" strokeLinecap="round" />
        <rect x="118" y="150" width="184" height="118" rx="56" fill="#0b0d1a" />
        {/* 눈 */}
        {EYES.map((e, i) => (
          <g key={i}>
            <ellipse cx={e.cx} cy={e.cy} rx="30" ry="34" fill="#fff" />
            <g className="hc-pupil" style={pupil}>
              <circle cx={e.cx} cy={e.cy} r="15" fill="#0066FF" />
              <circle cx={e.cx} cy={e.cy} r="8" fill="#000" />
              <circle cx={e.cx + 5} cy={e.cy - 6} r="4" fill="#fff" />
            </g>
            <rect className="hc-lid" x={e.cx - 32} y={e.cy - 36} width="64" height="72" fill="#0b0d1a" />
          </g>
        ))}
        {/* 볼 */}
        <ellipse cx="140" cy="246" rx="12" ry="7" fill="#ff6ec4" opacity="0.7" />
        <ellipse cx="280" cy="246" rx="12" ry="7" fill="#ff6ec4" opacity="0.7" />
        <path d="M196 250 Q210 262 224 250" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
      </svg>
      {tiltAsk && (
        <button type="button" className="tilt-btn" onClick={askTilt}>
          기울여서 눈 맞추기
        </button>
      )}
    </div>
  )
}
