import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { generationApi } from '../../api'
import { AuthImage } from '../../components/common'
import { MODE_LABEL, fmtDate } from '../../utils/format'
import { roleLabel, useAuth } from '../../store/auth'
import CreateHeader, { Sidebar } from '../../features/create/CreateHeader'
import '../../features/create/create.css'
import '../create/history.css'
import './mypage.css'

/** 오늘 남은 횟수를 한 칸씩 나눠 보여 준다(쓴 칸은 비어 보인다). */
function UsageCells({ usage }) {
  if (!usage) return null
  if (usage.unlimited) return <p className="mp-usage-num">무제한</p>
  const cells = Array.from({ length: usage.limit }, (_, i) => i < usage.remaining)
  return (
    <>
      <p className="mp-usage-num">
        {usage.remaining}
        <span> / {usage.limit}회</span>
      </p>
      <div className="mp-cells" role="img" aria-label={`오늘 ${usage.limit}회 중 ${usage.remaining}회 남음`}>
        {cells.map((on, i) => (
          <span key={i} className={on ? 'is-on' : ''} />
        ))}
      </div>
    </>
  )
}

/** 마이페이지: 생성 페이지와 같은 틀 안에서 내 정보, 오늘 남은 횟수, 최근 작업을 보여 준다. */
export default function MyPage() {
  const user = useAuth((s) => s.user)
  const refresh = useAuth((s) => s.refresh)
  const [recent, setRecent] = useState(null)
  const navigate = useNavigate()

  useEffect(() => {
    refresh()
    generationApi
      .list({ mode: 'ALL', page: 0, size: 4 })
      .then(setRecent)
      .catch(() => setRecent({ items: [], totalElements: 0 }))
  }, [refresh])

  return (
    <div className="create-page">
      <div className="wrap">
        <CreateHeader cta={{ to: '/create', label: '생성하러 가기' }} />
        <div className="container">
          <Sidebar />
          <main className="page-content">
            {!user ? (
              <div className="hs-empty"><p>불러오는 중이에요…</p></div>
            ) : (
              <>
                <div className="hs-top">
                  <h1>마이페이지</h1>
                </div>

                <div className="mp-grid">
                  <section className="mp-panel mp-profile">
                    <span className="mp-avatar" aria-hidden>{user.nickname.slice(0, 1)}</span>
                    <div className="mp-who">
                      <p className="mp-name">{user.nickname}</p>
                      <p className="mp-role">{user.demo ? '데모회원 · 생성 횟수를 방문자와 함께 써요' : roleLabel(user)}</p>
                    </div>
                    <dl className="mp-kv">
                      <div><dt>이메일</dt><dd>{user.email}</dd></div>
                      <div><dt>가입일</dt><dd>{fmtDate(user.createdAt)}</dd></div>
                    </dl>
                  </section>

                  <section className="mp-panel">
                    <h2>오늘 남은 생성 횟수</h2>
                    <UsageCells usage={user.usage} />
                    <p className="mp-hint">매일 자정(한국 시간)에 다시 채워져요. 실패한 생성은 횟수에서 빠져요.</p>
                  </section>
                </div>

                <section className="mp-recent">
                  <div className="mp-recent-head">
                    <h2>최근 작업</h2>
                    {recent?.totalElements > 0 && <Link to="/create/history">전체 보기 ({recent.totalElements})</Link>}
                  </div>
                  {!recent && <div className="hs-empty is-small"><p>불러오는 중이에요…</p></div>}
                  {recent && recent.items.length === 0 && (
                    <div className="hs-empty is-small">
                      <p>아직 만든 결과가 없어요.</p>
                      <Link to="/create" className="hs-btn is-primary">첫 리소스 만들기</Link>
                    </div>
                  )}
                  {recent && recent.items.length > 0 && (
                    <ul className="hs-grid">
                      {recent.items.map((g) => (
                        <li key={g.id} className="hs-card">
                          <button type="button" className="hs-thumb" onClick={() => navigate(`/create?open=${g.id}`)} aria-label="다시 열기">
                            {g.status === 'SUCCEEDED' ? (
                              <AuthImage id={g.id} variant="thumb" alt={g.prompt || '생성 결과'} />
                            ) : (
                              <span className={`hs-status s-${g.status}`}>{g.status === 'FAILED' ? '실패' : '만드는 중'}</span>
                            )}
                            <span className="hs-mode">{MODE_LABEL[g.mode]}</span>
                          </button>
                          <div className="hs-info">
                            <p className="hs-prompt" title={g.prompt}>{g.prompt || '(스케치만 사용)'}</p>
                            <p className="hs-meta">{fmtDate(g.createdAt)}</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </>
            )}
          </main>
        </div>
      </div>
    </div>
  )
}
