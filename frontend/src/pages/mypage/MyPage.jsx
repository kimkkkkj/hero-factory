import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Loading } from '../../components/common'
import { fmtDate } from '../../utils/format'
import Icon from '../../components/Icon'
import Logo from '../../components/Logo'
import { roleLabel, useAuth } from '../../store/auth'
import './mypage.css'

function Info({ user }) {
  const u = user.usage
  const pct = u?.unlimited ? 100 : Math.round(((u?.remaining ?? 0) / Math.max(1, u?.limit ?? 1)) * 100)
  return (
    <div className="my-cards">
      <section className="my-card">
        <h2>회원 정보</h2>
        <dl className="kv">
          <div><dt>닉네임</dt><dd>{user.nickname}</dd></div>
          <div><dt>이메일</dt><dd>{user.email}</dd></div>
          <div><dt>회원 등급</dt><dd><span className="tier-pill">{roleLabel(user)}</span></dd></div>
          <div><dt>가입일</dt><dd>{fmtDate(user.createdAt)}</dd></div>
        </dl>
      </section>
      <section className="my-card">
        <h2>오늘 남은 생성 횟수</h2>
        <p className="usage-big">
          {u?.unlimited ? '무제한' : <>{u?.remaining}<span>/{u?.limit}회</span></>}
        </p>
        <div className="usage-bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="남은 생성 횟수">
          <span style={{ width: `${pct}%` }} />
        </div>
        <p className="field-hint">매일 자정(한국 시간)에 다시 채워져요. 실패한 생성은 횟수에서 빠져요.</p>
        <div className="my-links">
          <Link to="/create" className="btn btn-primary btn-sm"><Icon name="sparkle" size={14} /> 만들러 가기</Link>
          <Link to="/create/history" className="btn btn-outline btn-sm">내 작업함</Link>
        </div>
      </section>
    </div>
  )
}

export default function MyPage() {
  const user = useAuth((s) => s.user)
  const refresh = useAuth((s) => s.refresh)
  const logout = useAuth((s) => s.logout)
  const navigate = useNavigate()

  useEffect(() => {
    refresh()
  }, [refresh])

  if (!user) return <Loading />

  return (
    <div className="mypage">
      <header className="my-header">
        <div className="container my-header-row">
          <Logo tone="dark" height={22} />
          <nav>
            <Link to="/create">생성하기</Link>
            {user.role === 'ADMIN' && <Link to="/admin">관리자</Link>}
            <button type="button" onClick={() => { logout(); navigate('/') }}>로그아웃</button>
          </nav>
        </div>
      </header>
      <main className="container my-main">
        <div className="my-hello">
          <span className="my-avatar" aria-hidden>{user.nickname.slice(0, 1)}</span>
          <div>
            <h1>{user.nickname}님</h1>
            <p>{roleLabel(user)} · {user.email}</p>
          </div>
        </div>
        <Info user={user} />
      </main>
    </div>
  )
}
