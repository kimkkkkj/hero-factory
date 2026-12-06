import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { authApi } from '../../api'
import { useAuth } from '../../store/auth'
import { toast } from '../../store/ui'
import { AuthField, AuthShell } from './AuthShell'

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

  // 한 번 건드린(포커스를 뗀) 칸만 오류를 보여 준다
  const err = (k) => (touched[k] ? errors[k] : undefined)

  return (
    <AuthShell mode="signup" title="회원가입" sub="이메일로 1분이면 가입할 수 있어요.">
      <form className="auth-form" onSubmit={submit} noValidate>
        <AuthField id="su-email" label="이메일" type="email" autoComplete="email" value={form.email} onChange={set('email')} onBlur={blur('email')} error={err('email')} />
        <AuthField id="su-nick" label="닉네임" autoComplete="nickname" maxLength={12} value={form.nickname} onChange={set('nickname')} onBlur={blur('nickname')} error={err('nickname')} />
        <AuthField
          id="su-pw"
          label="비밀번호"
          type="password"
          autoComplete="new-password"
          value={form.password}
          onChange={set('password')}
          onBlur={blur('password')}
          error={err('password')}
          hint="영문과 숫자를 섞어 8자 이상"
        />
        <AuthField id="su-pw2" label="비밀번호 확인" type="password" autoComplete="new-password" value={form.password2} onChange={set('password2')} onBlur={blur('password2')} error={err('password2')} />
        {error && (
          <p className="auth-alert" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="auth-primary" disabled={busy}>
          가입하기
        </button>
      </form>
      <p className="auth-switch">
        이미 회원이신가요?
        <Link to={`/login${params.get('next') ? `?next=${encodeURIComponent(next)}` : ''}`}>로그인</Link>
      </p>
    </AuthShell>
  )
}
