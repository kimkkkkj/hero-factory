import { Link, useSearchParams } from 'react-router-dom'
import './auth.css'

const A = `${import.meta.env.BASE_URL}home/img/`

/** 로그인 화면 왼쪽: 홈 히어로 영상의 한 장면 */
function LoginBrand() {
  return (
    <aside className="auth-brand" aria-hidden>
      <img className="ab-bg" src={`${A}main1-poster.jpg`} alt="" />
      <div className="ab-shade" />
      <div className="ab-copy">
        <p className="ab-eyebrow">AI GAME ASSET STUDIO</p>
        <p className="ab-lead">
          아이디어 한 줄로
          <br />
          게임 리소스를 완성하세요.
        </p>
        <p className="ab-body">캐릭터 · 스프라이트 시트 · UI · 애니메이션까지, 한 곳에서 만들고 바로 내려받을 수 있어요.</p>
      </div>
    </aside>
  )
}

/** 회원가입 화면 왼쪽: 같은 장면에서 달과 창문만 크게 잘라 쓴다. 로그인(장면 전체)과 같은 세계관이지만 그림이 다르게 */
function SignupBrand() {
  return (
    <aside className="auth-brand is-signup" aria-hidden>
      <img className="ab-bg is-close" src={`${A}main1-poster.jpg`} alt="" />
      <div className="ab-shade" />
      <div className="ab-copy">
        <p className="ab-eyebrow">JOIN HERO FACTORY</p>
        <p className="ab-lead">
          스케치 한 장이
          <br />
          게임 리소스가 되기까지.
        </p>
        <p className="ab-body">그림 실력은 상관없어요. 동그라미 몇 개와 한 줄 설명이면 충분해요.</p>
      </div>
    </aside>
  )
}

/**
 * 로그인·회원가입 공통 틀. 왼쪽은 브랜드 패널, 오른쪽은 입력 폼.
 * 두 화면이 헷갈리지 않게 왼쪽 패널을 화면마다 다르게 두고, 폼 위에 로그인 | 회원가입 탭을 둔다.
 * 좁은 화면에서는 브랜드 패널을 숨기고 폼만 보인다.
 */
export function AuthShell({ mode, title, sub, tabs = true, children }) {
  const [params] = useSearchParams()
  const next = params.get('next')
  const q = next?.startsWith('/') ? `?next=${encodeURIComponent(next)}` : ''
  return (
    <div className={`auth-page is-${mode}`}>
      {mode === 'signup' ? <SignupBrand /> : <LoginBrand />}

      <div className="auth-side">
        <header className="auth-top">
          <Link to="/" className="auth-logo" aria-label="HERO FACTORY 홈으로">
            <img src={`${A}logo2.png`} alt="HERO" />
          </Link>
          <Link to="/" className="auth-home">
            홈으로
          </Link>
        </header>

        <main className="auth-window" key={mode}>
          {tabs && (
          <nav className="auth-tabs" aria-label="로그인 또는 회원가입">
            <Link to={`/login${q}`} replace aria-current={mode === 'login' ? 'page' : undefined}>
              로그인
            </Link>
            <Link to={`/signup${q}`} replace aria-current={mode === 'signup' ? 'page' : undefined}>
              회원가입
            </Link>
          </nav>
          )}
          <h1>{title}</h1>
          {sub && <p className="auth-sub">{sub}</p>}
          {children}
        </main>

        <p className="auth-foot">© 2026 HERO FACTORY</p>
      </div>
    </div>
  )
}

/** 이름표가 위에 있는 입력칸 */
export function AuthField({ id, label, error, hint, ...input }) {
  const describedBy = error ? `${id}-err` : hint ? `${id}-hint` : undefined
  return (
    <div className="af">
      <label htmlFor={id} className="af-label">
        {label}
      </label>
      <input id={id} className="af-input" aria-invalid={!!error} aria-describedby={describedBy} {...input} />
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
