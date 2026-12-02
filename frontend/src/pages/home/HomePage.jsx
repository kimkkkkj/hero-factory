import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fileUrl, storeApi } from '../../api'
import Icon from '../../components/Icon'
import Logo, { LogoMark } from '../../components/Logo'
import { useAuth } from '../../store/auth'
import HeroCharacter from './HeroCharacter'
import './home.css'

const SERVICES = [
  { mode: 'OBJECT', icon: 'cube', title: 'Object', ko: '캐릭터·오브젝트', text: '캔버스에 쓱쓱 그린 스케치와 설명을 합쳐 완성된 캐릭터·아이템 일러스트를 만들어요.' },
  { mode: 'SPRITE', icon: 'grid', title: 'Sprite Sheet', ko: '스프라이트 시트', text: '같은 캐릭터의 걷기·달리기·점프·공격 동작을 격자에 맞춘 시트로 한 번에.' },
  { mode: 'UI', icon: 'layout', title: 'UI/UX', ko: '게임 UI 요소', text: '버튼, HP/MP 바, 아이콘, 인벤토리 슬롯, 대화창을 한 장의 UI 키트로.' },
  { mode: 'ANIMATION', icon: 'film', title: 'Animation', ko: '애니메이션', text: '기준 캐릭터와 동작만 고르면 프레임 시트 생성 → 미리보기 재생 → GIF·PNG로 저장.' },
]

const PROBLEMS = [
  { key: 'RESOURCE', title: '리소스 제작 부담', text: '기획·개발·아트를 혼자 감당하는 인디 개발자에게 리소스 제작은 가장 큰 병목이에요.' },
  { key: 'QUALITY', title: '디자이너 부재', text: '디자이너 없이 만든 리소스는 게임 전체의 완성도를 끌어내려요.' },
  { key: 'COST', title: '높은 구매 비용', text: '외부 리소스는 비싸서 결국 품질과 타협하게 돼요.' },
]

function DemoLoop() {
  // 스케치 → 결과 비교: 선이 그려지고(sketch) 색이 입혀지는(result) 짧은 루프
  return (
    <div className="demo-loop" aria-label="스케치가 완성된 리소스로 바뀌는 시연 애니메이션" role="img">
      <div className="demo-pane">
        <span className="demo-tag">스케치</span>
        <svg viewBox="0 0 200 200" className="demo-sketch">
          <circle cx="100" cy="70" r="36" />
          <path d="M100 106 V160 M100 160 L72 190 M100 160 L128 190 M100 124 L150 92 M100 124 L60 140" />
          <path d="M150 92 L176 40" />
        </svg>
      </div>
      <div className="demo-arrow" aria-hidden>
        <Icon name="right" size={28} stroke={2.4} />
      </div>
      <div className="demo-pane result">
        <span className="demo-tag blue">AI 결과</span>
        <svg viewBox="0 0 200 200" className="demo-result">
          <path d="M60 196 Q40 150 70 120 L130 120 Q160 150 140 196 Z" fill="#111" />
          <rect x="74" y="112" width="52" height="70" rx="16" fill="#fff" stroke="#000" strokeWidth="4" />
          <rect x="90" y="128" width="20" height="24" rx="4" fill="#0066FF" />
          <circle cx="100" cy="70" r="40" fill="#fff" stroke="#000" strokeWidth="5" />
          <rect x="72" y="56" width="56" height="34" rx="17" fill="#0b0d1a" />
          <circle cx="88" cy="73" r="7" fill="#0066FF" />
          <circle cx="112" cy="73" r="7" fill="#0066FF" />
          <path d="M150 92 L178 36" stroke="#000" strokeWidth="12" strokeLinecap="round" />
          <path d="M150 92 L178 36" stroke="#FFC83D" strokeWidth="6" strokeLinecap="round" />
          <path d="M86 24 h28 M86 32 h28" stroke="#0066FF" strokeWidth="5" strokeLinecap="round" />
        </svg>
      </div>
    </div>
  )
}

function Showcase() {
  const [items, setItems] = useState(null)
  useEffect(() => {
    storeApi
      .home()
      .then((h) => setItems(h.best.slice(0, 8)))
      .catch(() => setItems([]))
  }, [])
  if (items && items.length === 0) return <p className="showcase-empty">쇼케이스를 불러오지 못했어요. 상점에서 리소스를 둘러보세요.</p>
  return (
    <ul className="showcase-grid">
      {(items || Array.from({ length: 8 }, (_, i) => ({ id: `s${i}` }))).map((p) => (
        <li key={p.id}>
          {p.thumbUrl ? (
            <Link to={`/store/products/${p.id}`} className="showcase-item">
              <img src={fileUrl(p.thumbUrl)} alt={p.title} loading="lazy" />
              <span>{p.title}</span>
            </Link>
          ) : (
            <div className="showcase-item skeleton" />
          )}
        </li>
      ))}
    </ul>
  )
}

export default function HomePage() {
  const user = useAuth((s) => s.user)
  return (
    <div className="home">
      <header className="home-nav">
        <Logo height={24} />
        <nav className="home-nav-actions" aria-label="주요 메뉴">
          {user ? (
            <Link to="/mypage" className="home-link">{user.nickname}님</Link>
          ) : (
            <Link to="/login" className="home-link">로그인</Link>
          )}
          <Link to="/store" className="btn btn-sm home-btn-outline">
            게임소스 구매하기 <span aria-hidden>↗</span>
          </Link>
          <Link to="/create" className="btn btn-sm home-btn-solid">생성하기</Link>
        </nav>
      </header>

      <section className="home-hero" aria-labelledby="hero-title">
        <h1 id="hero-title" className="hero-title">
          <span>HERO</span>
          <span>-FACTORY</span>
        </h1>
        <HeroCharacter />
        <div className="hero-copy">
          <p className="hero-kicker">게임 개발의 새로운 혁신</p>
          <p className="hero-lead">
            AI로 캐릭터·배경·아이템 등 게임 리소스를 <strong>아이디어만으로</strong> 생성하고, 제작 시간을 획기적으로 단축하세요.
          </p>
          <div className="hero-actions">
            <Link to="/create" className="btn btn-lg home-btn-solid">
              <Icon name="sparkle" size={18} fill="currentColor" stroke={0} /> 지금 만들어 보기
            </Link>
            <Link to="/store" className="btn btn-lg home-btn-outline">게임소스 둘러보기</Link>
          </div>
        </div>
      </section>

      <section className="home-section" aria-labelledby="svc-title">
        <div className="container">
          <p className="eyebrow">SERVICE</p>
          <h2 id="svc-title" className="section-title">
            상상만 하세요,
            <br />
            나머진 저희가.
          </h2>
          <ul className="service-grid">
            {SERVICES.map((s, i) => (
              <li key={s.mode}>
                <Link to={`/create?mode=${s.mode}`} className="service-card">
                  <span className="service-num">0{i + 1}</span>
                  <Icon name={s.icon} size={40} stroke={1.5} />
                  <h3>
                    {s.title} <span>{s.ko}</span>
                  </h3>
                  <p>{s.text}</p>
                  <span className="service-go">
                    만들어 보기 <Icon name="right" size={16} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="home-section dark" aria-labelledby="problem-title">
        <div className="container">
          <p className="eyebrow">PROBLEM</p>
          <h2 id="problem-title" className="section-title">
            디자이너 없는 게임 개발,
            <br />세 가지 벽이 있어요.
          </h2>
          <ul className="problem-grid">
            {PROBLEMS.map((p) => (
              <li key={p.key} className="problem-card">
                <span className="problem-key">{p.key}</span>
                <h3>{p.title}</h3>
                <p>{p.text}</p>
              </li>
            ))}
          </ul>
          <p className="problem-answer">
            → HERO FACTORY는 <strong>1인 개발자 · 대학생 개발자 · 디자이너가 없는 팀</strong>을 위해 만들었어요.
          </p>
        </div>
      </section>

      <section className="home-section blue" aria-labelledby="demo-title">
        <div className="container demo-wrap">
          <div>
            <p className="eyebrow">HOW IT WORKS</p>
            <h2 id="demo-title" className="section-title">
              쓱쓱 그리면 →
              <br />
              고퀄리티 바로 완성
            </h2>
            <ol className="demo-steps">
              <li><b>1</b> 캔버스에 대충 스케치하거나 이미지를 올려요</li>
              <li><b>2</b> 원하는 모습을 한국어로 설명해요 (추천 문장도 받아요)</li>
              <li><b>3</b> 스타일·시드를 골라 ✦ 이미지 만들기</li>
              <li><b>4</b> 저장하고, 공유하고, 상점에 팔아요</li>
            </ol>
          </div>
          <DemoLoop />
        </div>
      </section>

      <section className="home-section" aria-labelledby="show-title">
        <div className="container">
          <p className="eyebrow">SHOWCASE</p>
          <h2 id="show-title" className="section-title">생성 리소스 쇼케이스</h2>
          <Showcase />
        </div>
      </section>

      <section className="home-section soft" aria-labelledby="store-title">
        <div className="container">
          <p className="eyebrow">STORE &amp; MEMBERSHIP</p>
          <h2 id="store-title" className="section-title">만들고, 사고, 팔아요.</h2>
          <div className="store-intro">
            <Link to="/store" className="intro-card">
              <Icon name="store" size={36} stroke={1.5} />
              <h3>히어로팩토리 쇼핑몰</h3>
              <p>캐릭터·애니메이션·UI·스프라이트·오브젝트 리소스를 사고, 내가 만든 결과를 판매 등록할 수 있어요.</p>
              <span className="service-go">쇼핑몰 가기 <Icon name="right" size={16} /></span>
            </Link>
            <Link to="/store/subscribe" className="intro-card purple">
              <Icon name="infinity" size={36} stroke={1.8} />
              <h3>멤버십 구독</h3>
              <p>프리미엄 리소스 접근, 구독 기간 무제한 다운로드, 하루 생성 횟수 확대. 연간 ₩11,000/월부터.</p>
              <span className="service-go">요금제 보기 <Icon name="right" size={16} /></span>
            </Link>
          </div>
        </div>
      </section>

      <section className="home-cta" aria-labelledby="cta-title">
        <h2 id="cta-title">
          상상만 하세요,
          <br />
          나머진 저희가.
        </h2>
        <Link to="/create" className="btn btn-lg home-btn-solid">
          <Icon name="sparkle" size={18} fill="currentColor" stroke={0} /> 생성하기
        </Link>
      </section>

      <footer className="home-footer">
        <LogoMark height={20} />
        <p>
          HERO FACTORY · 2024 하이미디어 아카데미 팀 프로젝트(팀 &lsquo;영화감독&rsquo;)를 2026년에 풀스택으로 다시 만든 포트폴리오입니다.
          <br />
          포트폴리오 데모 — 결제와 구독은 실제로 청구되지 않습니다.
        </p>
        <nav aria-label="푸터 메뉴">
          <Link to="/store/notices">공지사항</Link>
          <Link to="/store/inquiries">고객문의</Link>
          <Link to="/store/subscribe">구독하기</Link>
        </nav>
      </footer>
    </div>
  )
}
