import { Link } from 'react-router-dom'
import { LogoMark } from '../components/Logo'

export default function NotFound() {
  return (
    <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: 'var(--c-black)', color: 'var(--c-white)', textAlign: 'center', padding: 'var(--sp-6)' }}>
      <div style={{ display: 'grid', gap: 'var(--sp-5)', justifyItems: 'center' }}>
        <LogoMark height={32} />
        <p style={{ fontSize: 'var(--fs-56)', fontWeight: 900, lineHeight: 1 }}>404</p>
        <p style={{ color: 'var(--c-text-dark-2)' }}>페이지를 찾을 수 없어요. 주소를 다시 확인해 주세요.</p>
        <Link to="/" className="btn btn-primary">홈으로 가기</Link>
      </div>
    </main>
  )
}
