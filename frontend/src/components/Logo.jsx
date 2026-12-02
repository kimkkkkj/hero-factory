import { Link } from 'react-router-dom'

/**
 * "H≡RO" 워드마크. 원본 logo.png(흰색 HERO)를 SVG로 다시 그리고, E 자리를 가로선 3개(≡)로 표현했다.
 * tone: 'light'(흰 글자, 어두운 배경용) | 'dark'(검정 글자)
 */
export function LogoMark({ tone = 'light', height = 26, accent = true }) {
  const fg = tone === 'light' ? 'var(--c-white)' : 'var(--c-black)'
  const bar = accent ? 'var(--c-blue)' : fg
  return (
    <svg height={height} viewBox="0 0 122 32" role="img" aria-label="HERO FACTORY">
      {/* H */}
      <rect x="0" y="2" width="6" height="28" fill={fg} />
      <rect x="18" y="2" width="6" height="28" fill={fg} />
      <rect x="6" y="13" width="12" height="6" fill={fg} />
      {/* ≡ */}
      <rect x="31" y="2" width="22" height="6" fill={bar} />
      <rect x="31" y="13" width="22" height="6" fill={bar} />
      <rect x="31" y="24" width="22" height="6" fill={bar} />
      {/* R */}
      <path d="M60 2h14a9 9 0 0 1 3.6 17.2L83 30h-7l-4.6-9.6H66V30h-6V2zm6 6v6.6h8a3.3 3.3 0 0 0 0-6.6h-8z" fill={fg} fillRule="evenodd" />
      {/* O */}
      <path d="M104 2a14 14 0 1 1 0 28 14 14 0 0 1 0-28zm0 6a8 8 0 1 0 0 16 8 8 0 0 0 0-16z" fill={fg} fillRule="evenodd" />
    </svg>
  )
}

export default function Logo({ to = '/', tone = 'light', height = 24, className }) {
  return (
    <Link to={to} className={className} aria-label="HERO FACTORY 홈으로" style={{ display: 'inline-flex', alignItems: 'center' }}>
      <LogoMark tone={tone} height={height} />
    </Link>
  )
}
