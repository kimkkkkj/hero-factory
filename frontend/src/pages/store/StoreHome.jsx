import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fileUrl, storeApi } from '../../api'
import { ErrorState } from '../../components/common'
import Icon from '../../components/Icon'
import { ProductCard } from './StoreLayout'

const SLIDES = [
  { badge: 'NEW', title: '생생한 자연과 디테일한 아이템', text: '나무·바위·풀숲까지, 바로 쓰는 오브젝트 팩', to: '/store/products?category=OBJECT', bg: 'linear-gradient(120deg,#0b3d2e,#1f7a4d 60%,#a7c957)' },
  { badge: 'BEST', title: '움직임까지 완성된 캐릭터', text: '걷기·달리기·공격 스프라이트 시트 모음', to: '/store/products?category=SPRITE', bg: 'linear-gradient(120deg,#000,#0066ff 70%,#7873f5)' },
  { badge: 'MEMBERSHIP', title: '모든 기능을 무제한으로', text: '구독하면 프리미엄 리소스 무제한 다운로드', to: '/store/subscribe', bg: 'linear-gradient(120deg,#3d2fb8,#7873f5 60%,#ff6ec4)' },
]

const SHORTCUTS = [
  { icon: 'star', label: '베스트', to: '/store/products?badge=BEST' },
  { icon: 'sparkle', label: '신규', to: '/store/products?badge=NEW' },
  { icon: 'minus', label: '할인', to: '/store/products?badge=SALE' },
  { icon: 'check', label: '금주 추천', to: '/store/products?sort=popular' },
  { icon: 'layout', label: '템플릿', to: '/store/products?category=UI' },
  { icon: 'grid', label: '2D', to: '/store/products?category=SPRITE' },
  { icon: 'cube', label: '3D', to: '/store/products?q=3D' },
]

function BannerSlider({ images }) {
  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)
  useEffect(() => {
    if (paused) return undefined
    const t = setInterval(() => setI((v) => (v + 1) % SLIDES.length), 5000)
    return () => clearInterval(t)
  }, [paused])
  const s = SLIDES[i]
  return (
    <section
      className="banner"
      style={{ background: s.bg }}
      aria-roledescription="carousel"
      aria-label="기획전 배너"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="banner-copy" aria-live="polite">
        <span className="banner-badge">{s.badge}</span>
        <h2>{s.title}</h2>
        <p>{s.text}</p>
        <Link to={s.to} className="btn btn-sm banner-btn">
          자세히 보기 <Icon name="right" size={14} />
        </Link>
      </div>
      <div className="banner-art" aria-hidden>
        {images[i] && <img src={fileUrl(images[i])} alt="" />}
      </div>
      <div className="banner-ctrl">
        <button type="button" onClick={() => setI((v) => (v - 1 + SLIDES.length) % SLIDES.length)} aria-label="이전 배너">
          <Icon name="left" size={18} />
        </button>
        <span>
          {i + 1} / {SLIDES.length}
        </span>
        <button type="button" onClick={() => setI((v) => (v + 1) % SLIDES.length)} aria-label="다음 배너">
          <Icon name="right" size={18} />
        </button>
      </div>
    </section>
  )
}

function Section({ title, to, items }) {
  return (
    <section className="store-section">
      <div className="section-head">
        <h2>{title}</h2>
        <Link to={to}>
          더보기 <Icon name="right" size={14} />
        </Link>
      </div>
      <ul className="product-grid">
        {items.map((p) => (
          <li key={p.id}>
            <ProductCard p={p} />
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function StoreHome() {
  const [home, setHome] = useState(null)
  const [error, setError] = useState('')
  const load = useCallback(() => {
    setError('')
    storeApi.home().then(setHome).catch((e) => setError(e.message))
  }, [])
  useEffect(load, [load])

  const images = home ? [home.latest[0]?.thumbUrl, home.best[0]?.thumbUrl, home.sale[0]?.thumbUrl] : []

  return (
    <div className="container store-home">
      <BannerSlider images={images} />
      <nav className="shortcuts" aria-label="바로가기">
        {SHORTCUTS.map((s) => (
          <Link key={s.label} to={s.to} className="shortcut">
            <span className="shortcut-icon">
              <Icon name={s.icon} size={26} stroke={1.6} />
            </span>
            {s.label}
          </Link>
        ))}
      </nav>
      {error && <ErrorState message={error} onRetry={load} />}
      {!home && !error && (
        <ul className="product-grid">
          {Array.from({ length: 8 }, (_, i) => (
            <li key={i} className="skeleton" style={{ aspectRatio: '3/4' }} />
          ))}
        </ul>
      )}
      {home && (
        <>
          <Section title="베스트" to="/store/products?sort=popular" items={home.best} />
          <Section title="신규 리소스" to="/store/products?sort=latest" items={home.latest} />
          <Section title="오픈기념 할인" to="/store/products?badge=SALE" items={home.sale} />
          <Section title="금주 추천" to="/store/products" items={home.weekly} />
        </>
      )}
      <section className="sell-cta">
        <div>
          <h2>내가 만든 리소스도 팔 수 있어요</h2>
          <p>내 작업함의 결과를 상점에 등록하면 관리자 승인 후 노출돼요.</p>
        </div>
        <Link to="/create/history" className="btn btn-dark">판매 등록하러 가기</Link>
      </section>
    </div>
  )
}
