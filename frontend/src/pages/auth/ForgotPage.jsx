import { useState } from 'react'
import { Link } from 'react-router-dom'
import { authApi } from '../../api'
import { AuthField, AuthShell } from './AuthShell'

/** 비밀번호 찾기: 이메일을 받으면 가입 여부와 관계없이 같은 안내를 띄운다 */
export default function ForgotPage() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await authApi.requestReset(email.trim())
      setSent(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (sent) {
    return (
      <AuthShell mode="login" tabs={false} title="메일을 확인해 주세요">
        <div className="auth-done">
          <p>
            <b>{email.trim()}</b>
          </p>
          <p>가입된 이메일이라면 비밀번호 재설정 링크를 보냈습니다.</p>
          <p>링크는 30분 동안 한 번만 쓸 수 있습니다. 메일이 보이지 않으면 스팸함도 확인해 주세요.</p>
        </div>
        <Link to="/login" className="auth-primary is-link">
          로그인으로 돌아가기
        </Link>
      </AuthShell>
    )
  }

  return (
    <AuthShell mode="login" tabs={false} title="비밀번호 찾기" sub="가입한 이메일을 입력하면 비밀번호를 다시 정할 수 있는 링크를 보내 드립니다.">
      <form className="auth-form" onSubmit={submit} noValidate>
        <AuthField id="email" label="이메일" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        {error && (
          <p className="auth-alert" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="auth-primary" disabled={busy || !email.trim()}>
          재설정 링크 받기
        </button>
      </form>
      <p className="auth-switch">
        비밀번호가 생각나셨나요?
        <Link to="/login">로그인</Link>
      </p>
    </AuthShell>
  )
}
