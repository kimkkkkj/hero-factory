import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../store/auth'
import './home.css'

/*
 * 홈. 원본 시안(Downloads/main/index.html)의 히어로(움직이는 캐릭터 + 배경 영상)와 마지막 섹션 구조를 살리고,
 * 나머지는 요즘 톤으로 다시 짰다.
 *  - 헤더: 로고 · 섹션 메뉴(알약) · 로그인/회원가입(또는 내 작업함/마이페이지) · 생성하기. 스크롤하면 고정 + 어두운 유리 배경.
 *  - 히어로: 큰 제목이 캐릭터 뒤에 깔리고, 소개 문구는 오른쪽 아래 유리 카드.
 *  - 섹션마다 생김새를 다르게 했다: 서비스(게임 모드 고르기) · 시연 영상(챕터 플레이어) ·
 *    스프라이트 시트(프레임 도구) · 갤러리(캐릭터 도감) · FAQ(펼쳐 둔 목록). 화면에 들어오면 올라오며 나타난다(data-reveal).
 *  - 원본의 쇼핑몰·BEST ITEM(없는 스토어로 연결)은 갤러리로, 가짜 사업자 정보 푸터는 한 줄짜리 간단한 푸터로 바꿨다.
 *  - 원본의 커스텀 커서는 빼고 기본 마우스 커서를 쓴다.
 */


/** 생성 모드(원본 문구, 'SPLIGHT' 오타만 바로잡음). key 는 생성 화면의 ?mode= 값 */
const SERVICES = [
  { key: 'OBJECT', en: 'OBJECT', ko: '오브젝트', text: '복잡한 디자인 지식 없이도 원하는 오브젝트를 직접 만들어, 게임 환경에 생동감을 더할 수 있습니다.' },
  { key: 'SPRITE', en: 'SPRITE SHEET', ko: '스프라이트 시트', text: '걷기, 달리기, 점프, 공격 등 다양한 동작 애니메이션을 지원하여, 캐릭터와 오브젝트에 생동감을 더할 수 있습니다.' },
  { key: 'UI', en: 'UI/UX', ko: 'UI/UX', text: '버튼·HP 바·아이콘처럼 플레이어가 게임을 쉽게 탐색할 수 있는 UI 요소를 만들어, 복잡한 기능도 간단하게 쓸 수 있게 도와줍니다.' },
  { key: 'ANIMATION', en: 'ANIMATION', ko: '애니메이션', text: 'AI가 생성한 기본 애니메이션을 프레임 단위로 세밀하게 조정하여, 자연스러운 움직임을 표현할 수 있습니다.' },
]

/** 시연 영상 (원본 문구) */
const DEMOS = [
  {
    video: '11.mp4',
    chip: '스프라이트 시트',
    title: '스프라이트 시트 시연',
    text: '스프라이트 시트 생성 기능으로 캐릭터와 오브젝트에 생동감 있는 애니메이션이 더해지는 과정을 확인해 보세요. 텍스트와 스케치만으로 간단하게 설정해도, AI가 다양한 프레임을 자동으로 만들어 자연스러운 동작을 표현합니다.',
  },
  {
    video: '33.mp4',
    chip: '캐릭터',
    title: '캐릭터 시연',
    text: '스케치와 간단한 텍스트 설명만으로 AI가 세부적인 특징을 더해 독창적인 캐릭터를 완성하는 과정을 보여줍니다.',
  },
  {
    video: '22.mp4',
    chip: 'UI/UX',
    title: 'UI/UX 시연',
    text: 'AI로 게임의 UI/UX 디자인을 간편하게 만드는 과정을 보여줍니다. 사용자 친화적인 인터페이스를 빠르게 구성해 보세요.',
  },
]

/** 갤러리: 원본 BEST ITEM 이미지를 예시로 쓴다(가격·스토어 링크는 뺐다). 실제 생성 결과가 생기면 교체 */
const GALLERY = [
  { img: '001.png', title: '용감한 친구들', count: 9 },
  { img: '002.png', title: '전세계 친구들', count: 9 },
  { img: '003.png', title: '동물 페이스', count: 9 },
  { img: '004.png', title: '동물 친구들', count: 12 },
  { img: '005.png', title: '저쪽동네 친구들', count: 12 },
]

/** 헤더 메뉴: 섹션 id 와 이름 */
const MENU = [
  { id: 'section2', label: '서비스' },
  { id: 'demo', label: '시연 영상' },
  { id: 'section3', label: '스프라이트 시트' },
  { id: 'faq', label: 'FAQ' },
]

/**
 * 자주 묻는 질문. 답은 실제 서비스 동작에 맞춘다
 * (로그인 필요·데모 계정, 회원 하루 5회 = application.yml LIMIT_USER_DAILY 기본값, 실패 시 환불, 스케치 선택, GIF/PNG 저장).
 */
const FAQ = [
  {
    q: '회원가입 없이도 써 볼 수 있나요?',
    a: '이미지 생성은 로그인 후 이용할 수 있어요. 가입이 번거롭다면 로그인 화면의 ‘데모 계정으로 둘러보기’로 바로 체험해 보세요. 데모 계정은 방문자들이 함께 쓰는 계정이라 생성 횟수도 함께 나눠 써요.',
  },
  {
    q: '하루에 몇 번 만들 수 있나요?',
    a: '회원 한 명당 하루 5번까지 만들 수 있고, 매일 자정(한국 시간)에 다시 채워져요. 서버 문제로 생성에 실패하면 쓴 횟수는 돌려드려요. 포트폴리오 데모 서비스라 같은 네트워크와 서비스 전체의 하루 생성량에도 한도가 있어요.',
  },
  {
    q: '그림을 못 그려도 괜찮나요?',
    a: '네. 스케치 없이 원하는 모습을 글로만 설명해도 만들 수 있고, 가지고 있는 이미지를 올려 바탕으로 쓸 수도 있어요. 어떻게 설명할지 막막하면 ‘추천 받기’로 설명 문장을 제안받아 보세요.',
  },
  {
    q: '어떤 리소스를 만들 수 있나요?',
    a: '캐릭터·아이템 같은 오브젝트, 동작별 스프라이트 시트, 버튼·HP 바 같은 게임 UI, 프레임 애니메이션까지 네 가지예요. 기본·픽셀아트·카툰·다크 판타지·치비·수채화·셀 셰이딩 중 원하는 스타일도 고를 수 있어요.',
  },
  {
    q: '애니메이션은 어떻게 저장하나요?',
    a: '기준 캐릭터와 걷기·달리기·공격·점프·대기 중 동작을 고르면 프레임 시트가 만들어져요. 화면에서 속도를 조절하며 미리 재생해 보고, GIF 또는 프레임별 PNG 묶음(zip)으로 내려받을 수 있어요.',
  },
  {
    q: '만든 결과물은 어디서 다시 보고 공유하나요?',
    a: '만든 결과물은 모두 ‘내 작업함’에 자동으로 저장돼요. 결과 화면에서 링크를 복사하거나 X(트위터)로 바로 공유할 수 있고, 링크를 받은 사람은 로그인하지 않아도 볼 수 있어요.',
  },
]

/** FAQ: 움직임 없이 질문과 답을 모두 펼쳐 둔 두 줄 목록 */
function FaqList() {
  return (
    <div className="hf-inner">
      <div className="fq-head" data-reveal-seq>
        <h2 id="faq-title" className="fq-title">
          자주 묻는 질문
        </h2>
        <p className="fq-sub">더 자세한 사용법은 생성 화면의 ⓘ 가이드에 있어요.</p>
      </div>
      <dl className="fq-grid">
        {FAQ.map((f, i) => (
          <div key={f.q} className="fq-item" data-reveal style={{ '--d': `${(i % 2) * 140}ms` }}>
            <dt>
              <span className="fq-no">{String(i + 1).padStart(2, '0')}</span>
              {f.q}
            </dt>
            <dd>{f.a}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

/**
 * 헤더 메뉴: 둥근 알약 하나가 메뉴 사이를 미끄러진다.
 * 지금 섹션 메뉴 위에 머물고, 마우스를 올리면 그 메뉴로 옮겨 갔다가 떠나면 돌아온다.
 */
function HeaderMenu({ active, onGo }) {
  const links = useRef({})
  const [hover, setHover] = useState(null)
  const [pill, setPill] = useState(null)
  const target = hover ?? active

  useEffect(() => {
    const place = () => {
      const el = target && links.current[target]
      setPill(el ? { left: el.offsetLeft, width: el.offsetWidth } : null)
    }
    place()
    window.addEventListener('resize', place)
    return () => window.removeEventListener('resize', place)
  }, [target])

  return (
    <ul className="hn-menu" onMouseLeave={() => setHover(null)}>
      <li
        className={`hn-pill ${pill ? 'is-on' : ''} ${hover && hover !== active ? 'is-hover' : ''}`}
        style={pill ? { transform: `translateX(${pill.left}px)`, width: pill.width } : undefined}
        aria-hidden
      />
      {MENU.map((m) => (
        <li key={m.id}>
          <a
            ref={(el) => (links.current[m.id] = el)}
            href={`#${m.id}`}
            className={`${active === m.id ? 'is-active' : ''} ${target === m.id ? 'is-target' : ''}`}
            aria-current={active === m.id ? 'true' : undefined}
            onMouseEnter={() => setHover(m.id)}
            onFocus={() => setHover(m.id)}
            onBlur={() => setHover(null)}
            onClick={(e) => onGo(e, m.id)}
          >
            {m.label}
          </a>
        </li>
      ))}
    </ul>
  )
}

/** 버튼 안 화살표 아이콘. currentColor 를 따른다. */
const Arrow = () => (
  <svg className="hb-ico hb-arrow" viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
)
const A = `${import.meta.env.BASE_URL}home/`
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * 자동재생 영상. autoPlay 속성을 쓰지 않아(preload="none") 화면 근처에 오기 전에는 내려받지 않고,
 * 화면에 보일 때만 재생하고 벗어나면 멈춘다. paused 이면 보이더라도 멈춰 둔다.
 * React 는 muted 를 HTML 속성으로 남기지 않아 자동재생이 막힐 수 있으므로 직접 켠다.
 */
function Video({ src, id, poster, paused = false, eager = false }) {
  const ref = useRef(null)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const v = ref.current
    if (!v) return undefined
    v.muted = true
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: '200px 0px' })
    io.observe(v)
    return () => io.disconnect()
  }, [])
  useEffect(() => {
    const v = ref.current
    if (!v) return
    if (visible && !paused) v.play().catch(() => {})
    else v.pause()
  }, [visible, paused])
  return (
    <video ref={ref} muted loop playsInline preload={eager ? 'auto' : 'none'} poster={poster} id={id} aria-hidden>
      <source src={`${A}video/${src}`} type="video/mp4" />
    </video>
  )
}

/** 배경 영상 일시정지/재생 아이콘 */
const PauseIcon = ({ paused }) => (
  <svg className="hb-ico" viewBox="0 0 24 24" aria-hidden fill="currentColor">
    {paused ? <path d="M8 5.5v13l10.5-6.5z" /> : <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />}
  </svg>
)

/** 8×8 픽셀 아이템 아이콘. 글자 하나가 한 칸, '.' 은 빈칸 */
const PIX_COLOR = { w: '#ffffff', s: '#c9d4e8', g: '#ffd36b', o: '#d99a2b', b: '#8a5a2b', c: '#bfe9ff', r: '#ff5a4f', d: '#b8322b', l: '#8af5a6' }
const ITEMS = [
  { name: '검', rows: ['......ww', '.....wsw', '....wsw.', 'g..wsw..', '.gwsw...', '..gg....', '.b.g....', 'b.......'] },
  { name: '물약', rows: ['...bb...', '...cc...', '..c..c..', '.crrrrc.', '.rwrrrd.', '.rrrrrd.', '.rrrrdd.', '..dddd..'] },
  { name: '하트', rows: ['.rr..rr.', 'rwrrrrrd', 'rrrrrrrd', 'rrrrrrrd', '.rrrrrd.', '..rrdd..', '...dd...', '........'] },
  { name: '코인', rows: ['..gggg..', '.gwggoo.', 'gwgoogoo', 'gggoggoo', 'gggoggoo', 'ggggggoo', '.gggooo.', '..oooo..'] },
  { name: '열쇠', rows: ['.ggg....', 'g...g...', 'g...o...', '.ooo....', '..g.....', '..gg....', '..g.....', '..go....'] },
]

function PixelIcon({ rows }) {
  const cells = []
  rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (PIX_COLOR[ch]) cells.push(<rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={PIX_COLOR[ch]} />)
    }),
  )
  return (
    <svg viewBox="0 0 8 8" shapeRendering="crispEdges" aria-hidden>
      {cells}
    </svg>
  )
}

/** 모드 고르기 화면의 오른쪽 미리보기 */
function ModePreview({ k }) {
  if (k === 'OBJECT') return <img className="mm-img" src={`${A}img/002.png`} alt="픽셀아트 캐릭터 오브젝트 예시" />
  if (k === 'SPRITE')
    return (
      <div className="mm-sheet">
        <img src={`${A}img/sheet-jump.png`} alt="강아지 점프 동작 8프레임을 4칸 2줄로 정리한 스프라이트 시트 예시" />
      </div>
    )
  if (k === 'ANIMATION')
    return (
      <div className="mm-anim" role="img" aria-label="곰이 팔을 흔들며 춤추는 8프레임 애니메이션 예시">
        <span className="mm-sprite" style={{ backgroundImage: `url(${A}img/dance-bear.png)`, '--n': 8, aspectRatio: '309 / 334' }} />
        <span className="mm-anim-fps">10 FPS · 8 프레임</span>
      </div>
    )
  // UI: 게임 UI 요소를 코드로 그린 견본
  return (
    <div className="mm-ui" role="img" aria-label="게임 UI 요소 예시: 체력·마나 바, 버튼, 인벤토리">
      <div className="mm-ui-bars">
        <span className="mm-ui-label">HP</span>
        <span className="mm-ui-bar hp">
          <i />
        </span>
        <span className="mm-ui-label">MP</span>
        <span className="mm-ui-bar mp">
          <i />
        </span>
      </div>
      <div className="mm-ui-btns">
        <span className="mm-ui-btn is-main">START</span>
        <span className="mm-ui-btn">OPTION</span>
      </div>
      <div className="mm-ui-inv">
        {ITEMS.map((it, i) => (
          <span key={it.name} className={`mm-ui-slot ${i === 1 ? 'is-sel' : ''}`}>
            <PixelIcon rows={it.rows} />
          </span>
        ))}
      </div>
    </div>
  )
}

/**
 * 서비스 섹션: 게임 메뉴처럼 왼쪽에서 모드를 고르면 오른쪽 화면이 바뀐다.
 * 처음에는 몇 초마다 다음 모드로 넘어가고, 사용자가 한 번이라도 고르면 자동 넘김을 멈춘다.
 * 위/아래 화살표 키로도 고를 수 있다(탭 목록 키보드 규칙).
 */
function ModeMenu() {
  const [sel, setSel] = useState(0)
  const [auto, setAuto] = useState(() => !reducedMotion())
  const tabs = useRef([])
  useEffect(() => {
    if (!auto) return undefined
    const id = setInterval(() => setSel((n) => (n + 1) % SERVICES.length), 4200)
    return () => clearInterval(id)
  }, [auto])
  const pick = (i, focus) => {
    setAuto(false)
    setSel(i)
    if (focus) tabs.current[i]?.focus()
  }
  const onKey = (e, i) => {
    const n = SERVICES.length
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') pick((i + 1) % n, true)
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') pick((i - 1 + n) % n, true)
    else return
    e.preventDefault()
  }
  const s = SERVICES[sel]
  return (
    <div className="hf-inner mm-wrap">
      <div className="mm-left">
        <h2 className="mm-title" data-reveal>
          오늘은 뭘
          <br />
          만들어 볼까요?
        </h2>
        <div className="mm-menu" role="tablist" aria-label="생성 모드" aria-orientation="vertical" data-reveal-seq style={{ '--d': '160ms' }}>
          {SERVICES.map((m, i) => (
            <button
              key={m.key}
              ref={(el) => (tabs.current[i] = el)}
              type="button"
              role="tab"
              id={`mm-tab-${i}`}
              aria-selected={sel === i}
              aria-controls="mm-panel"
              tabIndex={sel === i ? 0 : -1}
              className={`mm-item ${sel === i ? 'is-on' : ''}`}
              onClick={() => pick(i)}
              onKeyDown={(e) => onKey(e, i)}
            >
              <span className="mm-cursor" aria-hidden>
                ▶
              </span>
              <span className="mm-num" aria-hidden>
                {String(i + 1).padStart(2, '0')}
              </span>
              <span className="mm-ko">{m.ko}</span>
              <span className="mm-en">{m.en}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="mm-panel" id="mm-panel" role="tabpanel" aria-labelledby={`mm-tab-${sel}`} data-reveal style={{ '--d': '280ms' }}>
        <div className="mm-screen">
          <span className="mm-screen-tag">{s.en} MODE</span>
          <div className="mm-view" key={s.key}>
            <ModePreview k={s.key} />
          </div>
        </div>
        <div className="mm-info" key={`t-${s.key}`}>
          <p className="mm-text">{s.text}</p>
          <Link to={`/create?mode=${s.key}`} className="mm-go">
            이 모드로 만들기
            <Arrow />
          </Link>
        </div>
      </div>
    </div>
  )
}

/**
 * 시연 영상: 챕터가 있는 플레이어. 위쪽 챕터 탭으로 영상을 바꾸고, 아래에 그 영상 설명을 둔다.
 */
function DemoPlayer() {
  const [idx, setIdx] = useState(0)
  const d = DEMOS[idx]
  return (
    <div className="hf-inner">
      <div className="dp-top" data-reveal-seq>
        <h2 className="dp-title">
          만드는 과정을
          <br />
          영상으로 담았어요.
        </h2>
        <div className="dp-chapters" role="tablist" aria-label="시연 영상 고르기">
          {DEMOS.map((c, i) => (
            <button
              key={c.video}
              type="button"
              role="tab"
              aria-selected={idx === i}
              aria-controls="dp-panel"
              className={`dp-chapter ${idx === i ? 'is-on' : ''}`}
              onClick={() => setIdx(i)}
            >
              <span className="dp-ch-no">CH.{i + 1}</span>
              <span className="dp-ch-name">{c.chip}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="dp-panel" id="dp-panel" role="tabpanel" data-reveal style={{ '--d': '280ms' }}>
        <div className="dp-screen">
          <Video key={d.video} src={d.video} poster={`${A}img/${d.video.replace('.mp4', '-poster.jpg')}`} />
        </div>
        <div className="dp-caption" key={`c-${d.video}`}>
          <h3>{d.title}</h3>
          <p>{d.text}</p>
        </div>
      </div>
    </div>
  )
}

/**
 * 스프라이트 시트 예시. sheet = 원본 시트(크게 보기), strip = 배경을 지우고 프레임을 같은 칸에 맞춰 한 줄로 늘어놓은 그림.
 * frames = 프레임 수, ms = 한 프레임 보여 주는 시간, ratio = 한 칸의 가로/세로.
 */
const SHEETS = [
  { name: '점프하는 강아지', label: '점프', sheet: 'sheet-dog-jump.jpg', strip: 'jump-dog.png', ratio: '333 / 375', frames: 8, ms: 110 },
  { name: '달리는 토끼', label: '달리기', sheet: 'sheet-rabbit.jpg', strip: 'run-rabbit.png', ratio: '298 / 356', frames: 8, ms: 90 },
  { name: '파란 불꽃', label: '이펙트', sheet: 'sheet-fire.jpg', strip: 'fx-fire.png', ratio: '158 / 300', frames: 8, ms: 90 },
]

/**
 * 마지막 섹션 무대의 캐릭터 선택 화면. 두 캐릭터가 조명 아래 나란히 서서 각자 동작을 반복한다.
 * n = 프레임 수, f = 한 프레임 시간(초)
 */
const ACTORS = [
  { key: 'dog', tag: '1P', name: 'POODLE', strip: 'jump-dog.png', ratio: '333 / 375', n: 8, f: 0.11, h: 1.38 },
  { key: 'bear', tag: '2P', name: 'BEAR', strip: 'dance-bear.png', ratio: '309 / 334', n: 8, f: 0.1 },
]

/**
 * 마지막 섹션 밤하늘의 픽셀 별. 제목이 있는 가운데는 비우고 양옆에 모았다.
 * x·y = 위치(%), s = 한 픽셀 크기(px), big = 십자 모양 큰 별, c = 색, d = 반짝임 시작 지연(초)
 */
const STARS = [
  { x: 6, y: 10, s: 3, d: 0.4 },
  { x: 11, y: 34, s: 4, big: true, c: '#ffd36b', d: 1.6 },
  { x: 17, y: 16, s: 2, d: 2.2 },
  { x: 3, y: 26, s: 2, d: 3.8 },
  { x: 4, y: 52, s: 3, d: 0.9 },
  { x: 21, y: 58, s: 2, d: 3.1 },
  { x: 14, y: 72, s: 4, big: true, c: '#4fe3d4', d: 0.2 },
  { x: 25, y: 8, s: 3, d: 1.2 },
  { x: 8, y: 86, s: 2, d: 2.7 },
  { x: 27, y: 40, s: 2, d: 3.6 },
  { x: 19, y: 46, s: 3, d: 2.0 },
  { x: 31, y: 22, s: 2, d: 0.7 },
  { x: 37, y: 5, s: 3, d: 1.9 },
  { x: 2, y: 68, s: 3, big: true, c: '#fff', d: 3.0 },
  { x: 63, y: 6, s: 3, d: 0.6 },
  { x: 69, y: 24, s: 2, d: 3.5 },
  { x: 74, y: 12, s: 2, d: 2.4 },
  { x: 88, y: 9, s: 4, big: true, c: '#fff', d: 1.1 },
  { x: 94, y: 28, s: 3, d: 3.3 },
  { x: 79, y: 36, s: 2, d: 0.1 },
  { x: 84, y: 22, s: 2, d: 2.6 },
  { x: 90, y: 48, s: 4, big: true, c: '#ffd36b', d: 2.9 },
  { x: 97, y: 62, s: 3, d: 1.5 },
  { x: 82, y: 66, s: 2, d: 3.9 },
  { x: 73, y: 54, s: 3, d: 2.1 },
  { x: 92, y: 82, s: 2, d: 0.8 },
  { x: 77, y: 78, s: 3, big: true, c: '#4fe3d4', d: 1.3 },
  { x: 98, y: 14, s: 2, d: 0.3 },
  { x: 33, y: 64, s: 2, d: 1.7 },
  { x: 67, y: 70, s: 2, d: 3.4 },
  { x: 41, y: 80, s: 2, d: 2.5 },
  { x: 59, y: 84, s: 2, d: 0.5 },
]

const actorStyle = (c) => ({
  backgroundImage: `url(${A}img/${c.strip})`,
  aspectRatio: c.ratio,
  '--n': c.n,
  '--f': `${c.f}s`,
  '--h': c.h ?? 1,
})

/**
 * 스프라이트 시트: 시트 한 장이 프레임 6개로 나뉘어 걷는 모습이 되는 걸 보여 주는 작은 도구.
 * 큰 미리보기와 아래 타임라인이 같은 프레임 번호를 따라간다. 프레임을 누르면 그 장면에서 멈춘다.
 */
function SpriteStudio({ onZoom }) {
  const [sel, setSel] = useState(0)
  const [frame, setFrame] = useState(0)
  const [playing, setPlaying] = useState(() => !reducedMotion())
  const [visible, setVisible] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting))
    if (ref.current) io.observe(ref.current)
    return () => io.disconnect()
  }, [])
  useEffect(() => {
    if (!playing || !visible) return undefined
    const id = setInterval(() => setFrame((f) => (f + 1) % SHEETS[sel].frames), SHEETS[sel].ms)
    return () => clearInterval(id)
  }, [playing, visible, sel])
  const sh = SHEETS[sel]
  const n = sh.frames
  const bg = (f) => ({
    backgroundImage: `url(${A}img/${sh.strip})`,
    backgroundSize: `${n * 100}% 100%`,
    backgroundPosition: `${(f / (n - 1)) * 100}% 0`,
    aspectRatio: sh.ratio,
  })
  return (
    <div className="hf-inner ss-wrap" ref={ref}>
      <div className="ss-left" data-reveal-seq>
        <h2 className="ss-title">
          프레임을 이으면
          <br />
          캐릭터가 움직여요.
        </h2>
        <p className="ss-sub">동작을 프레임으로 나눠 스프라이트 시트 한 장에 담아요. 프레임을 눌러 한 장씩 넘겨 보세요.</p>
        <div className="ss-pick" role="group" aria-label="캐릭터 고르기">
          {SHEETS.map((s, i) => (
            <button
              key={s.sheet}
              type="button"
              aria-pressed={sel === i}
              className={`ss-pick-btn ${sel === i ? 'is-on' : ''}`}
              onClick={() => {
                setSel(i)
                setFrame(0)
              }}
            >
              {s.name}
            </button>
          ))}
        </div>
        <button type="button" className="ss-sheet-link" onClick={() => onZoom(`${A}img/${sh.sheet}`)}>
          원본 시트 크게 보기
          <Arrow />
        </button>
      </div>
      <div className="ss-right" data-reveal style={{ '--d': '280ms' }}>
        <div className="ss-stage">
          <span className="ss-frame-no">
            FRAME {frame + 1} / {n}
          </span>
          <span className="ss-char" role="img" aria-label={`${sh.name} ${sh.label} 애니메이션`} style={bg(frame)} />
          <span className="ss-floor" aria-hidden />
        </div>
        <div className="ss-timeline">
          <button
            type="button"
            className="ss-play"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? '일시정지' : '재생'}
          >
            <PauseIcon paused={!playing} />
          </button>
          <ol className="ss-cells" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
            {Array.from({ length: n }, (_, f) => (
              <li key={f}>
                <button
                  type="button"
                  className={`ss-cell ${frame === f ? 'is-on' : ''}`}
                  aria-label={`${f + 1}번 프레임 보기`}
                  onClick={() => {
                    setPlaying(false)
                    setFrame(f)
                  }}
                >
                  <span className="ss-cell-img" style={bg(f)} />
                  <span className="ss-cell-no">{f + 1}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  )
}

export default function HomePage() {
  const navigate = useNavigate()
  const user = useAuth((s) => s.user)
  const brows = useRef(null)
  const eyes = useRef(null)
  const mouth = useRef(null)
  // 스프라이트 모달: display 와 show 클래스를 따로 두어 원본처럼 페이드 인/아웃
  const [modalSrc, setModalSrc] = useState(null)
  const [modalShow, setModalShow] = useState(false)
  // 움직임 줄이기 설정이면 배경 영상은 멈춘 채로 시작한다
  const [heroPaused, setHeroPaused] = useState(reducedMotion)
  // 모바일(1000px 이하) 전체 화면 메뉴
  const [menuOpen, setMenuOpen] = useState(false)
  useEffect(() => {
    if (!menuOpen) return undefined
    const root = document.documentElement
    root.style.overflow = 'hidden'
    const onKey = (e) => e.key === 'Escape' && setMenuOpen(false)
    const mq = window.matchMedia('(min-width: 1001px)')
    const onWide = () => mq.matches && setMenuOpen(false)
    document.addEventListener('keydown', onKey)
    mq.addEventListener('change', onWide)
    return () => {
      root.style.overflow = ''
      document.removeEventListener('keydown', onKey)
      mq.removeEventListener('change', onWide)
    }
  }, [menuOpen])

  useEffect(() => {
    document.documentElement.classList.add('legacy-home-root')
    const centerX = window.innerWidth / 2
    const centerY = window.innerHeight / 2
    const onMove = (e) => {
      const { clientX: x, clientY: y } = e
      if (brows.current) brows.current.style.transform = `translateY(${(y - centerY) / 40}px)`
      const ex = x > centerX ? (x - centerX) / 120 : (x - centerX) / 40
      if (eyes.current) eyes.current.style.transform = `translate(${ex}px, ${(y - centerY) / 60}px)`
      if (mouth.current) mouth.current.style.transform = `translateY(${(y - centerY) / 50}px)`
    }
    document.addEventListener('mousemove', onMove)
    return () => {
      document.documentElement.classList.remove('legacy-home-root')
      document.removeEventListener('mousemove', onMove)
    }
  }, [])

  const openModal = (src) => {
    setModalSrc(src)
    setTimeout(() => setModalShow(true), 10)
  }
  const closeModal = () => {
    setModalShow(false)
    setTimeout(() => setModalSrc(null), 500)
  }
  useEffect(() => {
    if (!modalSrc) return undefined
    const onKey = (e) => e.key === 'Escape' && closeModal()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [modalSrc])

  const goCreate = () => navigate('/create')

  // 헤더: 조금이라도 스크롤하면 유리 배경, 화면 가운데에 걸린 섹션의 메뉴를 강조
  const [scrolled, setScrolled] = useState(false)
  const [active, setActive] = useState(null)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: '-45% 0px -50% 0px' },
    )
    const targets = MENU.map((m) => document.getElementById(m.id)).filter(Boolean)
    targets.forEach((t) => io.observe(t))
    // 첫 화면(히어로)에서는 아무 메뉴도 강조하지 않는다
    const hero = document.querySelector('.legacy-home .hero-3')
    const heroIo = new IntersectionObserver(([e]) => e.isIntersecting && setActive(null), { rootMargin: '-45% 0px -50% 0px' })
    if (hero) heroIo.observe(hero)
    return () => {
      window.removeEventListener('scroll', onScroll)
      io.disconnect()
      heroIo.disconnect()
    }
  }, [])
  // data-reveal / data-reveal-seq 요소가 화면에 들어오면 한 번만 올라오며 나타난다.
  // seq 는 바로 아래 자식에 순번(--i)을 매겨 하나씩 이어서 올라오게 한다 (토스 홈처럼)
  useEffect(() => {
    document.querySelectorAll('.legacy-home [data-reveal-seq]').forEach((g) =>
      [...g.children].forEach((c, i) => c.style.setProperty('--i', i)),
    )
    const els = document.querySelectorAll('.legacy-home [data-reveal], .legacy-home [data-reveal-seq]')
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (!e.isIntersecting) return
          e.target.classList.add('is-in')
          io.unobserve(e.target)
        }),
      { threshold: 0.1, rootMargin: '0px 0px -12% 0px' },
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])

  const scrollToId = (e, id) => {
    e.preventDefault()
    setMenuOpen(false)
    const behavior = reducedMotion() ? 'auto' : 'smooth'
    if (id) document.getElementById(id)?.scrollIntoView({ behavior, block: 'start' })
    else window.scrollTo({ top: 0, behavior })
  }

  return (
    <div className="legacy-home">

      {/* 헤더 네비게이션 */}
      <nav className={`site-nav ${scrolled ? 'is-scrolled' : ''}`} aria-label="주요 메뉴">
        <div className="container">
          <div className="site-nmp4gation">
            <a href="#" onClick={(e) => scrollToId(e, null)} aria-label="맨 위로">
              <img src={`${A}img/logo2.png`} className="logo" alt="히어로팩토리" />
            </a>
            <HeaderMenu active={active} onGo={scrollToId} />
          </div>
          <div className="site-button">
            {user ? (
              <>
                <Link to="/create/history" className="hb-ghost">
                  내 작업함
                </Link>
                <Link to="/mypage" className="hb-ghost">
                  마이페이지
                </Link>
              </>
            ) : (
              <>
                <Link to="/login?next=/create" className="hb-ghost">
                  로그인
                </Link>
                <Link to="/signup" className="hb-ghost">
                  회원가입
                </Link>
              </>
            )}
            <button className="consult-btn" onClick={goCreate}>
              생성하기
              <Arrow />
            </button>
          </div>
          <button
            type="button"
            className={`hn-burger ${menuOpen ? 'is-open' : ''}`}
            aria-label={menuOpen ? '메뉴 닫기' : '메뉴 열기'}
            aria-expanded={menuOpen}
            aria-controls="m-menu"
            onClick={() => setMenuOpen((o) => !o)}
          >
            <span />
            <span />
          </button>
        </div>
      </nav>

      {/* 모바일 전체 화면 메뉴 */}
      <div id="m-menu" className={`m-menu ${menuOpen ? 'is-open' : ''}`} aria-hidden={!menuOpen} inert={!menuOpen}>
        <ul className="m-menu-list">
          {MENU.map((m, i) => (
            <li key={m.id} style={{ '--i': i }}>
              <a href={`#${m.id}`} onClick={(e) => scrollToId(e, m.id)}>
                {m.label}
              </a>
            </li>
          ))}
        </ul>
        <div className="m-menu-foot">
          <div className="m-menu-account">
            {user ? (
              <>
                <Link to="/create/history">내 작업함</Link>
                <Link to="/mypage">마이페이지</Link>
              </>
            ) : (
              <>
                <Link to="/login?next=/create">로그인</Link>
                <Link to="/signup">회원가입</Link>
              </>
            )}
          </div>
          <button className="m-menu-cta" onClick={goCreate}>
            생성하기
            <Arrow />
          </button>
        </div>
      </div>

      <section className="hero-3 overlay">
        <div className="container">
          {/* 캐릭터 이미지가 화면 중앙에 오도록 설정 */}
          {/* 얼굴 부품을 겹친 장식용 캐릭터라 화면 낭독에서는 뺀다 */}
          <div className="character" aria-hidden>
            <img src={`${A}img/magic_face.png`} alt="" className="default-img" />
            {/* 대체 이미지 (작은 화면에서만 보임) */}
            <img src={`${A}img/mobile.png`} alt="" className="alternate-img" />
            <div className="fringe">
              <img src={`${A}img/magic_hair.png`} alt="" />
            </div>
            <div className="eyebrows">
              <img ref={brows} src={`${A}img/magic_brow.png`} alt="" />
            </div>
            <div className="eyes">
              <img ref={eyes} src={`${A}img/magic_eyes.png`} alt="" />
            </div>
            <div className="mouth">
              <img ref={mouth} src={`${A}img/magic_mouth.png`} alt="" />
            </div>
          </div>
          {/* 제목은 캐릭터 뒤(영상과 캐릭터 사이)에 깔려 입체감을 준다 */}
          <h1 className="hero-title">HERO FACTORY</h1>
          {/* 소개 문구: 캐릭터 위에 바로 얹으면 읽기 어려워 오른쪽 아래 유리 카드로 묶었다 */}
          <div className="hero-card">
            <p className="hc-lead">게임 개발의 새로운 혁신을 경험하세요.</p>
            <p className="hc-body">
              AI 기술을 활용해 손쉽게 고퀄리티 리소스를 생성하고, 제작 시간을 획기적으로 단축할 수 있습니다. 이제 복잡한 디자인 작업
              없이도 아이디어만으로 캐릭터, 배경, 아이템 등 다양한 게임 리소스를 자동으로 생성해 보세요.
            </p>
            <div className="hc-actions">
              <button className="hc-primary" onClick={goCreate}>
                지금 생성하기
                <Arrow />
              </button>
              <a className="hc-ghost" href="#demo" onClick={(e) => scrollToId(e, 'demo')}>
                시연 영상 보기
              </a>
            </div>
          </div>
        </div>
        <Video src="main1.mp4" id="bg-video" poster={`${A}img/main1-poster.jpg`} paused={heroPaused} eager />
        <button
          type="button"
          className="hero-pause"
          aria-label={heroPaused ? '배경 영상 재생' : '배경 영상 일시정지'}
          aria-pressed={heroPaused}
          onClick={() => setHeroPaused((v) => !v)}
        >
          <PauseIcon paused={heroPaused} />
        </button>
      </section>

      {/* ---------- 서비스 ---------- */}
      <section id="section2" className="hf-section mm">
        <ModeMenu />
      </section>

      {/* ---------- 시연 영상 ---------- */}
      <section id="demo" className="hf-section alt">
        <DemoPlayer />
      </section>

      {/* 이미지 확대 모달 (스프라이트 시트·갤러리 공용) */}
      <div
        id="sprite-modal"
        className={`modal ${modalShow ? 'show' : ''}`}
        style={{ display: modalSrc ? 'flex' : 'none' }}
        onClick={closeModal}
        role="dialog"
        aria-modal="true"
        aria-label="이미지 크게 보기"
      >
        <span className="close" role="button" aria-label="닫기">
          &times;
        </span>
        {modalSrc && <img className="modal-content" id="modal-img" src={modalSrc} alt="" />}
      </div>

      {/* ---------- 스프라이트 시트 ---------- */}
      <section id="section3" className="hf-section">
        <SpriteStudio onZoom={openModal} />
      </section>

      {/* ---------- 갤러리 (예전 쇼핑몰·BEST ITEM 자리) ---------- */}
      <section id="gallery" className="hf-section alt">
        <div className="hf-inner">
          <div className="gl-top" data-reveal-seq>
            <h2 className="gl-title">캐릭터 도감</h2>
            <p className="gl-sub">픽셀아트 캐릭터 세트 예시예요. 눌러서 크게 볼 수 있어요.</p>
          </div>
          <ul className="gl-grid">
            {GALLERY.map((g, i) => (
              <li key={g.img} data-reveal style={{ '--d': `${i * 120}ms` }}>
                <button type="button" className="gl-card" onClick={() => openModal(`${A}img/${g.img}`)}>
                  <span className="gl-img">
                    <img src={`${A}img/${g.img}`} alt={`${g.title} 예시 이미지`} />
                  </span>
                  <span className="gl-cap">
                    <span className="gl-no">No.{String(i + 1).padStart(3, '0')}</span>
                    <span className="gl-name">{g.title}</span>
                    <span className="gl-count">캐릭터 {g.count}종</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---------- FAQ ---------- */}
      <section id="faq" className="hf-section" aria-labelledby="faq-title">
        <FaqList />
      </section>

      {/* 마지막 섹션: 게임 타이틀 화면. 가운데 제목과 START 버튼, 바닥에는 스프라이트 섹션의 세 캐릭터가 줄지어 걸어간다 */}
      <section id="start" className="st">
        <div className="st-sky" aria-hidden>
          {STARS.map((t) => (
            <span
              key={`${t.x}-${t.y}`}
              className={t.big ? 'st-star is-big' : 'st-star'}
              style={{ left: `${t.x}%`, top: `${t.y}%`, '--s': `${t.s}px`, color: t.c ?? '#fff', animationDelay: `-${t.d}s` }}
            />
          ))}
        </div>
        <div className="st-head" data-reveal-seq>
          <p className="st-press">PRESS START</p>
          <h2 className="st-title">
            당신의 첫 캐릭터,
            <br />
            지금 만들어 보세요.
          </h2>
          <p className="st-sub">
            스케치 한 장, 설명 한 줄이면 충분해요.
            <br />
            첫 캐릭터를 만들고 걷게 하는 데까지 바로 이어서 해 보세요.
          </p>
          <div className="st-actions">
            <button type="button" className="st-btn" onClick={goCreate}>
              <span aria-hidden>▶</span> 시작하기
            </button>
            <a className="st-link" href="#demo" onClick={(e) => scrollToId(e, 'demo')}>
              시연 영상 다시 보기
            </a>
          </div>
        </div>
        <div className="st-world" aria-hidden>
          {/* 지평선: 먼 픽셀 산 + 가까운 도시 실루엣(창 몇 개에 불) */}
          <div
            className="st-skyline"
            style={{ '--sky-far': `url(${A}img/sky-far.svg)`, '--sky-city': `url(${A}img/sky-city.svg)` }}
          />
          <div className="st-lineup">
            {ACTORS.map((c) => (
              <span key={c.key} className={`st-pc is-${c.key}`}>
                <span className="st-tag">{c.tag}</span>
                <span className="st-actor" style={actorStyle(c)} />
                <span className="st-name">{c.name}</span>
              </span>
            ))}
          </div>
          <div className="st-ground" />
        </div>
      </section>

      {/* 푸터: 로고 · 저작권 한 줄 · 맨 위로. 최소한만 둔다 */}
      <footer className="hf-footer">
        <div className="hf-inner ft-row">
          <div className="ft-left">
            <img src={`${A}img/logo2.png`} alt="히어로팩토리" className="ft-logo-img" />
            <p>© 2026 HERO FACTORY · 포트폴리오용 데모 서비스</p>
          </div>
          <a href="#" className="ft-totop" onClick={(e) => scrollToId(e, null)}>
            맨 위로
            <svg className="hb-ico" viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 19V5M6 11l6-6 6 6" />
            </svg>
          </a>
        </div>
      </footer>
    </div>
  )
}
