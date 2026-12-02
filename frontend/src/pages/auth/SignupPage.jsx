import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { authApi } from '../../api'
import { useAuth } from '../../store/auth'
import { toast } from '../../store/ui'
import { AuthShell } from './LoginPage'
import './auth.css'

function validate(f) {
  const e = {}
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) e.email = '이메일 형식이 올바르지 않아요.'
  if (f.password.length < 8 || !/[A-Za-z]/.test(f.password) || !/\d/.test(f.password)) e.password = '비밀번호는 영문과 숫자를 섞어 8자 이상으로 입력해 주세요.'
  if (f.password2 !== f.password) e.password2 = '비밀번호가 서로 달라요.'
  if (f.nickname.trim().length < 2 || f.nickname.trim().length > 12) e.nickname = '닉네임은 2~12자로 입력해 주세요.'
  return e
}

export default function SignupPage() {
  const [form, setForm] = useState({ email: '', password: '', password2: '', nickname: '' })
  const [touched, setTouched] = useState({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const setSession = useAuth((s) => s.setSession)
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = params.get('next')?.startsWith('/') ? params.get('next') : '/create'
  const errors = validate(form)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  const blur = (k) => () => setTouched({ ...touched, [k]: true })

  const submit = async (e) => {
    e.preventDefault()
    setTouched({ email: true, password: true, password2: true, nickname: true })
    if (Object.keys(errors).length) return
    setBusy(true)
    setError('')
    try {
      const session = await authApi.signup({ email: form.email.trim(), password: form.password, nickname: form.nickname.trim() })
      setSession(session)
      toast('가입을 환영해요! 가이드를 따라 첫 리소스를 만들어 보세요.', 'success')
      navigate(next, { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const fieldError = (k) => touched[k] && errors[k] && <p className="field-error" id={`${k}-err`}>{errors[k]}</p>

  return (
    <AuthShell title="회원가입" sub={`가입하면 하루 5회 무료로 리소스를 만들 수 있어요.`}>
      <form className="auth-form" onSubmit={submit} noValidate>
        <div className="field">
          <label htmlFor="su-email">이메일</label>
          <input id="su-email" className="input" type="email" autoComplete="email" value={form.email} onChange={set('email')} onBlur={blur('email')} aria-invalid={!!(touched.email && errors.email)} aria-describedby="email-err" />
          {fieldError('email')}
        </div>
        <div className="field">
          <label htmlFor="su-nick">닉네임</label>
          <input id="su-nick" className="input" autoComplete="nickname" value={form.nickname} onChange={set('nickname')} onBlur={blur('nickname')} maxLength={12} aria-invalid={!!(touched.nickname && errors.nickname)} aria-describedby="nickname-err" />
          {fieldError('nickname')}
        </div>
        <div className="field">
          <label htmlFor="su-pw">비밀번호</label>
          <input id="su-pw" className="input" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} onBlur={blur('password')} aria-invalid={!!(touched.password && errors.password)} aria-describedby="password-err" />
          {fieldError('password') || <p className="field-hint">영문과 숫자를 섞어 8자 이상</p>}
        </div>
        <div className="field">
          <label htmlFor="su-pw2">비밀번호 확인</label>
          <input id="su-pw2" className="input" type="password" autoComplete="new-password" value={form.password2} onChange={set('password2')} onBlur={blur('password2')} aria-invalid={!!(touched.password2 && errors.password2)} aria-describedby="password2-err" />
          {fieldError('password2')}
        </div>
        {error && <p className="field-error" role="alert">{error}</p>}
        <button type="submit" className="btn btn-dark btn-lg btn-block" disabled={busy}>
          가입하기
        </button>
      </form>
      <p className="auth-switch">
        이미 회원이신가요? <Link to="/login">로그인</Link>
      </p>
    </AuthShell>
  )
}
