import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useNavigate, useSearchParams } from 'react-router-dom'
import { fileUrl } from '../../api'
import { CATEGORIES, won } from '../../utils/format'
import Icon from '../../components/Icon'
import Logo from '../../components/Logo'
import NotificationBell from '../../components/NotificationBell'
import { useAuth } from '../../store/auth'
import { useUi } from '../../store/ui'
import './store.css'

const KEYWORDS = ['픽셀 기사', '스프라이트 시트', 'HP 바', '슬라임', '인벤토리', '타일셋', '마법 이펙트']

function KeywordRoller() {
  const [i, setI] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setI((v) => (v + 1) % KEYWORDS.length), 2500)
    return () => clearInterval(t)
  }, [])
  return (
    <Link to={`/store/products?q=${encodeURIComponent(KEYWORDS[i])}`} className="keyword-roller" aria-live="off" title="인기 검색어">
      <span className="kr-label">인기</span>
      <span className="kr-rank">{i + 1}</span>
      <span key={i} className="kr-word">{KEYWORDS[i]}</span>
    </Link>
  )
}

export function ProductCard({ p }) {
  return (
    <Link to={`/store/products/${p.id}`} className="product-card">
      <div className="pc-thumb">
        {p.thumbUrl ? <img src={fileUrl(p.thumbUrl)} alt="" loading="lazy" /> : <div className="skeleton" />}
        {p.badges?.length > 0 && (
          <div className="pc-badges">
            {p.badges.map((b) => (
              <span key={b} className={`badge badge-${b}`}>{b}</span>
            ))}
          </div>
        )}
      </div>
      <div className="pc-body">
        <p className="pc-title">{p.title}</p>
        {p.summary && <p className="pc-summary">{p.summary}</p>}
        <p className="pc-price">
          {p.discountRate > 0 && <span className="pc-rate">{p.discountRate}%</span>}
          <strong>{won(p.price)}</strong>
          {p.discountRate > 0 && <del>{won(p.listPrice)}</del>}
        </p>
      </div>
    </Link>
  )
}

export default function StoreLayout() {
  const user = useAuth((s) => s.user)
  const token = useAuth((s) => s.token)
  const logout = useAuth((s) => s.logout)
  const cartCount = useUi((s) => s.cartCount)
  const loadCartCount = useUi((s) => s.loadCartCount)
  const setCartCount = useUi((s) => s.setCartCount)
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [q, setQ] = useState(params.get('q') || '')
  const [allOpen, setAllOpen] = useState(false)
  const allRef = useRef(null)

  useEffect(() => {
    if (token) loadCartCount()
    else setCartCount(0)
  }, [token, loadCartCount, setCartCount])

  useEffect(() => {
    if (!allOpen) return undefined
    const close = (e) => !allRef.current?.contains(e.target) && setAllOpen(false)
    const key = (e) => e.key === 'Escape' && setAllOpen(false)
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', key)
    }
  }, [allOpen])

  const search = (e) => {
    e.preventDefault()
    navigate(`/store/products?q=${encodeURIComponent(q.trim())}`)
  }

  return (
    <div className="store">
      <div className="store-topband">
        <strong>히어로팩토리 쇼핑몰 오픈기념 혜택</strong> 전 상품 최대 56% 할인 ·{' '}
        <span className="topband-demo">포트폴리오 데모 — 실제 결제되지 않습니다</span>
      </div>
      <header className="store-header">
        <div className="container store-header-row">
          <Logo to="/store" tone="dark" height={22} className="store-logo" />
          <form className="store-search" role="search" onSubmit={search}>
            <label htmlFor="store-q" className="sr-only">리소스 검색</label>
            <input id="store-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="찾는 리소스를 검색해 보세요" />
            <button type="submit" aria-label="검색">
              <Icon name="search" />
            </button>
          </form>
          <nav className="store-util" aria-label="회원 메뉴">
            {user ? (
              <>
                <span className="util-name">{user.nickname}님</span>
                <button type="button" onClick={() => { logout(); navigate('/store') }}>로그아웃</button>
              </>
            ) : (
              <>
                <Link to="/login?next=/store">로그인</Link>
                <Link to="/signup">회원가입</Link>
              </>
            )}
            <Link to="/store/inquiries">고객센터</Link>
          </nav>
          <div className="store-icons">
            <NotificationBell tone="light" />
            <Link to="/store/cart" className="icon-btn store-icon" aria-label={`장바구니 ${cartCount}개`}>
              <Icon name="cart" />
              {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
            </Link>
            <Link to="/mypage" className="icon-btn store-icon" aria-label="마이페이지">
              <Icon name="user" />
            </Link>
          </div>
        </div>
        <nav className="store-gnb" aria-label="카테고리">
          <div className="container gnb-row">
            <div className="gnb-all" ref={allRef}>
              <button type="button" className="gnb-all-btn" aria-expanded={allOpen} onClick={() => setAllOpen((v) => !v)}>
                <Icon name="menu" size={18} /> 전체카테고리
              </button>
              {allOpen && (
                <div className="gnb-all-menu" role="menu">
                  <Link role="menuitem" to="/store/products" onClick={() => setAllOpen(false)}>전체 상품</Link>
                  {CATEGORIES.map((c) => (
                    <Link role="menuitem" key={c.key} to={`/store/products?category=${c.key}`} onClick={() => setAllOpen(false)}>
                      {c.label}
                    </Link>
                  ))}
                  <Link role="menuitem" to="/create" onClick={() => setAllOpen(false)}>✦ 직접 만들기</Link>
                </div>
              )}
            </div>
            <ul className="gnb-cats">
              {CATEGORIES.map((c) => (
                <li key={c.key}>
                  <NavLink
                    to={`/store/products?category=${c.key}`}
                    className={() => (params.get('category') === c.key ? 'active' : '')}
                  >
                    {c.label}
                  </NavLink>
                </li>
              ))}
            </ul>
            <ul className="gnb-right">
              <li><Link to="/store/notices">공지사항</Link></li>
              <li><Link to="/store/inquiries">고객문의</Link></li>
              <li><Link to="/store/subscribe" className="gnb-subscribe">구독하기</Link></li>
              <li className="gnb-roller"><KeywordRoller /></li>
            </ul>
          </div>
        </nav>
      </header>
      <main className="store-main">
        <Outlet />
      </main>
      <footer className="store-footer">
        <div className="container">
          <Logo to="/" tone="dark" height={18} />
          <p>히어로팩토리 쇼핑몰 · 포트폴리오 데모 서비스입니다. 결제·구독은 모의 결제로 처리되며 실제로 청구되지 않습니다.</p>
          <p className="store-footer-small">상품 이미지는 HERO FACTORY에서 코드로 생성한 샘플입니다. 최저가 {won(990)}부터.</p>
        </div>
      </footer>
    </div>
  )
}
