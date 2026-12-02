import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { generationApi } from '../../api'
import { AuthImage, Empty, ErrorState, Loading, Pagination } from '../../components/common'
import { MODE_LABEL, fmtDateTime } from '../../utils/format'
import Icon from '../../components/Icon'
import Logo from '../../components/Logo'
import Modal from '../../components/Modal'
import { toast } from '../../store/ui'
import '../../features/create/create.css'
import './history.css'

const FILTERS = [{ key: 'ALL', label: '전체' }, ...Object.entries(MODE_LABEL).map(([key, label]) => ({ key, label }))]
const STATUS = { QUEUED: '대기', RUNNING: '생성 중', SUCCEEDED: '완료', FAILED: '실패' }

/** 내 작업함: 모드 필터, 최신순, 다시 열기·삭제·상점에 등록. */
export default function HistoryPage() {
  const [mode, setMode] = useState('ALL')
  const [page, setPage] = useState(0)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [confirm, setConfirm] = useState(null)
  const navigate = useNavigate()

  const load = useCallback(async () => {
    setError('')
    try {
      setData(await generationApi.list({ mode, page, size: 12 }))
    } catch (e) {
      setError(e.message)
    }
  }, [mode, page])

  useEffect(() => {
    load()
  }, [load])

  const remove = async () => {
    try {
      await generationApi.remove(confirm.id)
      toast('삭제했어요.')
      setConfirm(null)
      load()
    } catch (e) {
      toast(e.message, 'error')
      setConfirm(null)
    }
  }

  return (
    <div className="create-page history-page">
      <header className="create-header">
        <div className="create-header-row">
          <Logo height={22} />
          <Link to="/create" className="btn btn-sm btn-primary" style={{ marginLeft: 'auto' }}>
            <Icon name="sparkle" size={14} /> 새로 만들기
          </Link>
        </div>
      </header>
      <main className="history-main">
        <div className="history-top">
          <h1>내 작업함</h1>
          <div className="history-filters" role="tablist" aria-label="모드 필터">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                role="tab"
                aria-selected={mode === f.key}
                className="chip"
                aria-checked={mode === f.key}
                onClick={() => {
                  setMode(f.key)
                  setPage(0)
                }}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {error && <ErrorState dark message={error} onRetry={load} />}
        {!error && !data && <Loading dark />}
        {data && data.items.length === 0 && (
          <Empty dark title="아직 만든 결과가 없어요">
            <Link to="/create" className="btn btn-primary btn-sm">첫 리소스 만들기</Link>
          </Empty>
        )}
        {data && data.items.length > 0 && (
          <>
            <ul className="history-grid">
              {data.items.map((g) => (
                <li key={g.id} className="history-card">
                  <div className="history-thumb">
                    {g.status === 'SUCCEEDED' ? (
                      <AuthImage id={g.id} variant="thumb" alt={g.prompt || '생성 결과'} />
                    ) : (
                      <div className={`history-status s-${g.status}`}>
                        <Icon name={g.status === 'FAILED' ? 'alert' : 'sparkle'} size={28} />
                        {STATUS[g.status]}
                      </div>
                    )}
                    <span className="history-mode">{MODE_LABEL[g.mode]}</span>
                  </div>
                  <div className="history-info">
                    <p className="history-prompt" title={g.prompt}>{g.prompt || '(스케치만 사용)'}</p>
                    <p className="history-meta">
                      {fmtDateTime(g.createdAt)} · {g.style || '기본'} · seed {g.seed}
                    </p>
                    {g.status === 'FAILED' && <p className="history-error">{g.error}</p>}
                  </div>
                  <div className="history-actions">
                    <button type="button" className="btn btn-sm btn-ghost-dark" onClick={() => navigate(`/create?open=${g.id}`)}>
                      다시 열기
                    </button>
                    {g.status === 'SUCCEEDED' && (
                      <Link className="btn btn-sm btn-ghost-dark" to={`/store/sell?generationId=${g.id}`}>
                        상점에 등록하기
                      </Link>
                    )}
                    <button type="button" className="icon-btn history-del" aria-label="삭제" onClick={() => setConfirm(g)}>
                      <Icon name="trash" size={16} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
            <div className="history-pagination">
              <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />
            </div>
          </>
        )}
      </main>
      <Modal
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title="결과를 삭제할까요?"
        tone="dark"
        size="sm"
        footer={
          <>
            <button type="button" className="btn btn-ghost-dark" onClick={() => setConfirm(null)}>취소</button>
            <button type="button" className="btn btn-danger" onClick={remove}>삭제</button>
          </>
        }
      >
        <p style={{ color: 'var(--c-text-dark-2)' }}>삭제하면 이미지와 공유 링크가 함께 사라지고 되돌릴 수 없어요. 상점에 등록한 상품은 그대로 남아요.</p>
      </Modal>
    </div>
  )
}
