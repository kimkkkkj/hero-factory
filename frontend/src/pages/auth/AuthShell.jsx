import { Link } from 'react-router-dom'
import './auth.css'

const A = `${import.meta.env.BASE_URL}home/img/`

/** 밤하늘의 픽셀 별. x·y = 위치(%), s = 한 픽셀 크기(px), big = 십자 별, c = 색, d = 반짝임 지연(초) */
const STARS = [
  { x: 6, y: 16, s: 3, d: 0.4 },
  { x: 14, y: 34, s: 4, big: true, c: '#ffd36b', d: 1.6 },
  { x: 22, y: 10, s: 2, d: 2.2 },
  { x: 4, y: 52, s: 2, d: 0.9 },
  { x: 27, y: 46, s: 2, d: 3.1 },
  { x: 18, y: 58, s: 3, d: 2.0 },
  { x: 33, y: 22, s: 2, d: 0.7 },
  { x: 67, y: 18, s: 2, d: 3.5 },
  { x: 74, y: 8, s: 3, d: 1.2 },
  { x: 86, y: 26, s: 4, big: true, c: '#4fe3d4', d: 0.2 },
  { x: 94, y: 12, s: 2, d: 2.7 },
  { x: 79, y: 44, s: 2, d: 3.6 },
  { x: 96, y: 50, s: 3, d: 1.9 },
  { x: 90, y: 62, s: 2, d: 0.1 },
  { x: 30, y: 12, s: 3, big: true, c: '#fff', d: 2.4 },
  { x: 58, y: 5, s: 2, d: 0.6 },
  { x: 41, y: 8, s: 2, d: 3.3 },
]

/**
 * 로그인·회원가입 공통 틀. 화면 전체가 하나의 밤하늘 무대(별·지평선·바닥)이고,
 * 가운데에 RPG 메뉴 창처럼 생긴 픽셀 테두리 창을 띄워 그 안에서 입력한다.
 * press = 창 맨 위 게임 문구(CONTINUE? / NEW GAME)
 */
export function AuthShell({ title, sub, press, children }) {
  return (
    <div className="auth-page">
      <div className="as-world" aria-hidden>
        {STARS.map((t) => (
          <span
            key={`${t.x}-${t.y}`}
            className={t.big ? 'as-star is-big' : 'as-star'}
            style={{ left: `${t.x}%`, top: `${t.y}%`, '--s': `${t.s}px`, color: t.c ?? '#fff', animationDelay: `-${t.d}s` }}
          />
        ))}
        <div className="as-skyline" style={{ '--sky-far': `url(${A}sky-far.svg)`, '--sky-city': `url(${A}sky-city.svg)` }} />
        <div className="as-floor" />
      </div>

      <header className="auth-top">
        <Link to="/" className="auth-logo" aria-label="HERO FACTORY 홈으로">
          <img src={`${A}logo2.png`} alt="HERO" />
        </Link>
        <Link to="/" className="auth-home">
          ← 홈으로
        </Link>
      </header>

      <main className="auth-window">
        <p className="aw-press" aria-hidden>
          {press}
        </p>
        <h1>{title}</h1>
        {sub && <p className="auth-sub">{sub}</p>}
        {children}
      </main>
    </div>
  )
}

/** 이름표가 위에 있는 입력칸. 고른 칸 왼쪽에 게임 메뉴처럼 ▶ 커서가 깜빡인다 */
export function AuthField({ id, label, error, hint, ...input }) {
  const describedBy = error ? `${id}-err` : hint ? `${id}-hint` : undefined
  return (
    <div className="af">
      <label htmlFor={id} className="af-label">
        {label}
      </label>
      <div className="af-box">
        <span className="af-cursor" aria-hidden>
          ▶
        </span>
        <input id={id} className="af-input" aria-invalid={!!error} aria-describedby={describedBy} {...input} />
      </div>
      {error ? (
        <p className="af-error" id={`${id}-err`}>
          {error}
        </p>
      ) : (
        hint && (
          <p className="af-hint" id={`${id}-hint`}>
            {hint}
          </p>
        )
      )}
    </div>
  )
}
