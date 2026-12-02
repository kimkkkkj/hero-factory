import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { adminApi } from '../../api'
import { Empty, ErrorState, Loading, Pagination } from '../../components/common'
import { MODE_LABEL, fmtDateTime } from '../../utils/format'
import Icon from '../../components/Icon'
import Logo from '../../components/Logo'
import { toast } from '../../store/ui'
import '../mypage/mypage.css'
import './admin.css'

const SECTIONS = [
  { key: 'dashboard', label: '대시보드', icon: 'grid' },
  { key: 'users', label: '회원 관리', icon: 'user' },
  { key: 'generations', label: '생성 기록', icon: 'sparkle' },
  { key: 'limits', label: '생성 상한', icon: 'lock' },
]

/** 목록 공통: 페이지 단위로 불러와 렌더링한다. */
function usePaged(fetcher, deps) {
  const [page, setPage] = useState(0)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const load = useCallback(() => {
    setError('')
    fetcher(page).then(setData).catch((e) => setError(e.message))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, ...deps])
  useEffect(load, [load])
  return { page, setPage, data, error, load }
}

function Dashboard() {
  const [d, setD] = useState(null)
  const [error, setError] = useState('')
  const load = useCallback(() => adminApi.dashboard().then(setD).catch((e) => setError(e.message)), [])
  useEffect(() => {
    load()
  }, [load])
  if (error) return <ErrorState message={error} onRetry={load} />
  if (!d) return <Loading />
  const totalModes = Object.values(d.modeRatio).reduce((a, b) => a + b, 0)
  const stats = [
    ['오늘 생성 수', d.todayGenerations],
    ['실패율', `${d.failRate}%`],
    ['전체 가입자', d.totalUsers],
    ['오늘 가입', d.todaySignups],
  ]
  return (
    <div className="admin-dash">
      <ul className="stat-grid">
        {stats.map(([k, v]) => (
          <li key={k} className="stat">
            <span>{k}</span>
            <strong>{v}</strong>
          </li>
        ))}
      </ul>
      <div className="my-cards">
        <section className="my-card">
          <h2>오늘 모드별 비율</h2>
          {totalModes === 0 ? (
            <p className="field-hint">오늘은 아직 생성이 없어요.</p>
          ) : (
            <ul className="ratio-list">
              {Object.entries(d.modeRatio).map(([m, n]) => {
                const pct = Math.round((n / totalModes) * 100)
                return (
                  <li key={m}>
                    <span className="ratio-label">{MODE_LABEL[m]}</span>
                    <span className="ratio-bar"><span style={{ width: `${pct}%` }} /></span>
                    <span className="ratio-val">{n}건 · {pct}%</span>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
        <section className="my-card">
          <h2>처리할 일</h2>
          <ul className="todo-list">
            <li><Link to="/admin?s=limits">오늘 사이트 생성량 <b>{d.globalUsedToday}/{d.globalLimit}</b></Link></li>
          </ul>
        </section>
      </div>
    </div>
  )
}

function Users() {
  const [q, setQ] = useState('')
  const [query, setQuery] = useState('')
  const { page, setPage, data, error, load } = usePaged((p) => adminApi.users({ q: query || undefined, page: p }), [query])
  const patch = async (u, body) => {
    try {
      await adminApi.patchUser(u.id, body)
      toast('변경했어요.', 'success')
      load()
    } catch (e) {
      toast(e.message, 'error')
    }
  }
  return (
    <>
      <form className="admin-search" onSubmit={(e) => { e.preventDefault(); setQuery(q); setPage(0) }}>
        <input className="input" placeholder="이메일 또는 닉네임 검색" value={q} onChange={(e) => setQ(e.target.value)} aria-label="회원 검색" />
        <button type="submit" className="btn btn-dark">검색</button>
      </form>
      {error && <ErrorState message={error} onRetry={load} />}
      {!data && !error && <Loading />}
      {data && (
        <div className="my-card">
          <table className="my-table">
            <thead><tr><th>ID</th><th>닉네임</th><th>이메일</th><th>권한</th><th>상태</th><th>가입일</th></tr></thead>
            <tbody>
              {data.items.map((u) => (
                <tr key={u.id}>
                  <td>{u.id}</td>
                  <td>{u.nickname}</td>
                  <td>{u.email}</td>
                  <td>{u.role}</td>
                  <td>
                    {u.role === 'ADMIN' ? '-' : (
                      <button type="button" className={`btn btn-sm ${u.status === 'ACTIVE' ? 'btn-outline' : 'btn-danger'}`} onClick={() => patch(u, { status: u.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE' })}>
                        {u.status === 'ACTIVE' ? '정지하기' : '정지 해제'}
                      </button>
                    )}
                  </td>
                  <td>{fmtDateTime(u.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination page={page} totalPages={data.totalPages} onChange={setPage} />
        </div>
      )}
    </>
  )
}

function Generations() {
  const [status, setStatus] = useState('')
  const [mode, setMode] = useState('')
  const { page, setPage, data, error, load } = usePaged((p) => adminApi.generations({ status: status || undefined, mode: mode || undefined, page: p }), [status, mode])
  return (
    <>
      <div className="admin-search">
        <select className="select" value={status} onChange={(e) => { setStatus(e.target.value); setPage(0) }} aria-label="상태">
          <option value="">모든 상태</option>
          <option value="SUCCEEDED">성공</option>
          <option value="FAILED">실패</option>
          <option value="RUNNING">생성 중</option>
          <option value="QUEUED">대기</option>
        </select>
        <select className="select" value={mode} onChange={(e) => { setMode(e.target.value); setPage(0) }} aria-label="모드">
          <option value="">모든 모드</option>
          {Object.entries(MODE_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
      </div>
      {error && <ErrorState message={error} onRetry={load} />}
      {!data && !error && <Loading />}
      {data && (
        <div className="my-card">
          <table className="my-table">
            <thead><tr><th>ID</th><th>회원</th><th>모드</th><th>프롬프트</th><th>상태</th><th>provider</th><th>소요</th><th>IP</th><th>일시</th></tr></thead>
            <tbody>
              {data.items.map((g) => (
                <tr key={g.id}>
                  <td>{g.id}</td>
                  <td>{g.nickname}</td>
                  <td>{MODE_LABEL[g.mode]}</td>
                  <td className="cell-prompt" title={g.error || g.prompt}>{g.prompt || '(스케치)'}{g.error && <span className="field-error"> · {g.error}</span>}</td>
                  <td><span className={`status-pill ${g.status === 'SUCCEEDED' ? 'ok' : ''}`}>{g.status}</span></td>
                  <td>{g.provider || '-'}</td>
                  <td>{g.durationMs != null ? `${(g.durationMs / 1000).toFixed(1)}s` : '-'}</td>
                  <td>{g.clientIp}</td>
                  <td>{fmtDateTime(g.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {data.items.length === 0 && <Empty title="생성 기록이 없어요" icon="sparkle" />}
          <Pagination page={page} totalPages={data.totalPages} onChange={setPage} />
        </div>
      )}
    </>
  )
}

function Limits() {
  const [d, setD] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    adminApi.limits().then(setD).catch((e) => setError(e.message))
  }, [])
  if (error) return <ErrorState message={error} />
  if (!d) return <Loading />
  return (
    <div className="my-cards">
      <section className="my-card">
        <h2>하루 생성 상한 (설정값)</h2>
        <dl className="kv">
          <div><dt>회원당</dt><dd>{d.userDaily}회</dd></div>
          <div><dt>IP당</dt><dd>{d.ipDaily}회</dd></div>
          <div><dt>사이트 전체</dt><dd>{d.globalDaily}회 (오늘 {d.globalUsedToday}회 사용)</dd></div>
          <div><dt>추천(회원당)</dt><dd>{d.recommendDaily}회</dd></div>
          <div><dt>관리자</dt><dd>제한 없음</dd></div>
        </dl>
        <p className="field-hint">값은 서버 환경변수(LIMIT_*)로 바꿔요. 모든 검사는 backend에서만 해요.</p>
      </section>
      <section className="my-card">
        <h2>AI 서버 상태</h2>
        <dl className="kv">
          {Object.entries(d.aiHealth || {}).map(([k, v]) => (
            <div key={k}><dt>{k}</dt><dd>{String(v)}</dd></div>
          ))}
        </dl>
      </section>
    </div>
  )
}

export default function AdminPage() {
  const [params, setParams] = useSearchParams()
  const s = SECTIONS.some((x) => x.key === params.get('s')) ? params.get('s') : 'dashboard'
  const current = SECTIONS.find((x) => x.key === s)
  return (
    <div className="admin">
      <aside className="admin-side">
        <Logo height={20} />
        <p className="admin-tag">ADMIN</p>
        <nav aria-label="관리 메뉴">
          {SECTIONS.map((x) => (
            <button key={x.key} type="button" className={s === x.key ? 'active' : ''} aria-current={s === x.key ? 'page' : undefined} onClick={() => setParams({ s: x.key })}>
              <Icon name={x.icon} size={18} /> {x.label}
            </button>
          ))}
        </nav>
        <Link to="/" className="admin-back">← 서비스로 돌아가기</Link>
      </aside>
      <main className="admin-main">
        <h1>{current.label}</h1>
        {s === 'dashboard' && <Dashboard />}
        {s === 'users' && <Users />}
        {s === 'generations' && <Generations />}
        {s === 'limits' && <Limits />}
      </main>
    </div>
  )
}
