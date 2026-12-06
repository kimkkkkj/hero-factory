import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { authApi } from '../../api'
import { toast } from '../../store/ui'
import { AuthField, AuthShell } from './AuthShell'

/** 메일 속 링크로 들어와 새 비밀번호를 정한다 */
export default function ResetPage() {
  const [params] = useSearchParams()
  const token = params.get('token') || ''
  const navigate = useNavigate()
  const [form, setForm] = useState({ password: '', again: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const mismatch = form.again && form.password !== form.again

  const submit = async (e) => {
    e.preventDefault()
    if (form.password !== form.again) return
    setBusy(true)
    setError('')
    try {
      await authApi.confirmReset(token, form.password)
      toast('비밀번호를 바꿨습니다. 새 비밀번호로 로그인해 주세요.', 'success')
      navigate('/login', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (!token) {
    return (
      <AuthShell mode="login" tabs={false} title="링크가 올바르지 않습니다">
        <div className="auth-done">
          <p>메일에 있는 링크를 그대로 눌러 주세요. 링크가 만료되었다면 다시 요청할 수 있습니다.</p>
        </div>
        <Link to="/forgot-password" className="auth-primary is-link">
          비밀번호 찾기 다시 요청
        </Link>
      </AuthShell>
    )
  }

  return (
    <AuthShell mode="login" tabs={false} title="새 비밀번호 정하기" sub="영문과 숫자를 함께 써서 8자 이상으로 정해 주세요.">
      <form className="auth-form" onSubmit={submit} noValidate>
        <AuthField id="password" label="새 비밀번호" type="password" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
        <AuthField
          id="again"
          label="새 비밀번호 확인"
          type="password"
          autoComplete="new-password"
          value={form.again}
          onChange={(e) => setForm({ ...form, again: e.target.value })}
          error={mismatch ? '비밀번호가 서로 다릅니다.' : undefined}
          required
        />
        {error && (
          <p className="auth-alert" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="auth-primary" disabled={busy || !form.password || form.password !== form.again}>
          비밀번호 바꾸기
        </button>
      </form>
      <p className="auth-switch">
        링크가 만료되었나요?
        <Link to="/forgot-password">다시 요청</Link>
      </p>
    </AuthShell>
  )
}
