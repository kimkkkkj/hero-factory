import { Link } from 'react-router-dom'

/** 서비스 로고 원본. 홈 · 로그인 · 생성 화면 · 관리자 · 공유 화면이 모두 이 한 장을 쓴다 */
export const LOGO_SRC = `${import.meta.env.BASE_URL}home/img/logo2.png`

/** HERO 워드마크(흰 글자 PNG). 어두운 바탕 전용 */
export function LogoMark({ height = 26 }) {
  return <img src={LOGO_SRC} alt="HERO FACTORY" height={height} style={{ display: 'block', width: 'auto', height }} />
}

export default function Logo({ to = '/', height = 24, className }) {
  return (
    <Link to={to} className={className} aria-label="HERO FACTORY 홈으로" style={{ display: 'inline-flex', alignItems: 'center' }}>
      <LogoMark height={height} />
    </Link>
  )
}
