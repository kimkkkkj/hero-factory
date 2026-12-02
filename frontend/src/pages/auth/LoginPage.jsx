import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { authApi } from '../../api'
import Icon from '../../components/Icon'
import { LogoMark } from '../../components/Logo'
import { useAuth } from '../../store/auth'
import { toast } from '../../store/ui'
import './auth.css'

export function AuthShell({ title, sub, children }) {
  return (
    <div className="auth-page">
      <aside className="auth-aside" aria-hidden>
        <Link to="/" className="auth-logo">
          <LogoMark height={28} />
        </Link>
        <p className="auth-slogan">
          상상만 하세요,
          <br />
          나머진 저희가.
        </p>
        <p className="auth-desc">쓱쓱 그리면 → 고퀄리티 게임 리소스가 바로 완성</p>
      </aside>
      <main className="auth-main">
        <div className="auth-card">
          <Link to="/" className="auth-mobile-logo" aria-label="홈으로">
            <LogoMark tone="dark" height={22} />
          </Link>
          <h1>{title}</h1>
          {sub && <p className="auth-sub">{sub}</p>}
          {children}
        </div>
      </main>
    </div>
  )
}

export default function LoginPage() {
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const setSession = useAuth((s) => s.setSession)
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = params.get('next')?.startsWith('/') ? params.get('next') : '/create'

  const done = (session) => {
    setSession(session)
    toast(`${session.user.nickname}님 환영합니다!`, 'success')
    navigate(next, { replace: true })
  }

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      done(await authApi.login(form))
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const demo = async () => {
    setBusy(true)
    setError('')
    try {
      done(await authApi.demo())
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell title="로그인" sub="HERO FACTORY에 오신 것을 환영해요.">
      <form className="auth-form" onSubmit={submit} noValidate>
        <div className="field">
          <label htmlFor="email">이메일</label>
          <input id="email" className="input" type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
        </div>
        <div className="field">
          <label htmlFor="password">비밀번호</label>
          <input id="password" className="input" type="password" autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
        </div>
        {error && <p className="field-error" role="alert">{error}</p>}
        <button type="submit" className="btn btn-dark btn-lg btn-block" disabled={busy || !form.email || !form.password}>
          로그인
        </button>
      </form>
      <div className="auth-divider"><span>또는</span></div>
      <button type="button" className="btn btn-primary btn-lg btn-block" onClick={demo} disabled={busy}>
        <Icon name="sparkle" size={16} fill="currentColor" stroke={0} /> 데모 계정으로 둘러보기
      </button>
      <p className="field-hint auth-demo-hint">포트폴리오 방문자용 일반회원 계정이에요. 생성 횟수는 일반회원과 같아요(방문자 공용).</p>
      <p className="auth-switch">
        아직 회원이 아니신가요? <Link to={`/signup${params.get('next') ? `?next=${encodeURIComponent(next)}` : ''}`}>회원가입</Link>
      </p>
    </AuthShell>
  )
}
