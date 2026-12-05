import { Link } from 'react-router-dom'
import './auth.css'

const A = `${import.meta.env.BASE_URL}home/img/`

/**
 * 로그인·회원가입 공통 틀. 왼쪽은 홈 히어로 영상의 한 장면(브랜드 패널), 오른쪽은 입력 폼.
 * 홈과 같은 어두운 남색 톤을 쓰되, 게임풍 장식(픽셀 창·깜빡이는 커서·게임 문구)은 빼고 차분하게 둔다.
 * 좁은 화면에서는 브랜드 패널을 숨기고 폼만 보인다.
 */
export function AuthShell({ title, sub, children }) {
  return (
    <div className="auth-page">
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

      <div className="auth-side">
        <header className="auth-top">
          <Link to="/" className="auth-logo" aria-label="HERO FACTORY 홈으로">
            <img src={`${A}logo2.png`} alt="HERO" />
          </Link>
          <Link to="/" className="auth-home">
            홈으로
          </Link>
        </header>

        <main className="auth-window">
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
