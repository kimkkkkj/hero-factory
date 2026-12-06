import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { authApi } from '../../api'
import { useAuth } from '../../store/auth'
import { toast } from '../../store/ui'
import Icon from '../../components/Icon'
import { AuthField, AuthShell } from './AuthShell'

export default function LoginPage() {
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const setSession = useAuth((s) => s.setSession)
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = params.get('next')?.startsWith('/') ? params.get('next') : '/create'
  // 비밀번호 찾기는 서버에 메일 설정이 있을 때만 보인다
  const [canReset, setCanReset] = useState(false)
  useEffect(() => {
    authApi
      .resetStatus()
      .then((r) => setCanReset(!!r.enabled))
      .catch(() => setCanReset(false))
  }, [])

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
    <AuthShell mode="login" title="로그인" sub="다시 만나서 반가워요. 지난번에 만든 리소스는 내 작업함에 그대로 있어요.">
      <form className="auth-form" onSubmit={submit} noValidate>
        <AuthField id="email" label="이메일" type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
        <AuthField id="password" label="비밀번호" type="password" autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
        {canReset && (
          <Link to="/forgot-password" className="auth-forgot">
            비밀번호를 잊으셨나요?
          </Link>
        )}
        {error && (
          <p className="auth-alert" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="auth-primary" disabled={busy || !form.email || !form.password}>
          로그인
        </button>
      </form>
      <div className="auth-guest">
        <p className="auth-or">또는</p>
        <button type="button" className="auth-demo" onClick={demo} disabled={busy}>
          <span className="auth-demo-badge">방문자용</span>
          데모 계정으로 둘러보기
          <Icon name="right" size={16} />
        </button>
        <p className="auth-demo-hint">
          포트폴리오 방문자용 일반회원 계정이에요.
          <br />
          생성 횟수는 일반회원과 같고, 방문자끼리 함께 써요.
        </p>
      </div>
      <p className="auth-switch">
        아직 회원이 아니신가요?
        <Link to={`/signup${params.get('next') ? `?next=${encodeURIComponent(next)}` : ''}`}>회원가입</Link>
      </p>
    </AuthShell>
  )
}
