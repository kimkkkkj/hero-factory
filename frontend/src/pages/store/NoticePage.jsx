import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { noticeApi } from '../../api'
import { Empty, ErrorState, Loading, Pagination } from '../../components/common'
import { fmtDate } from '../../utils/format'

function NoticeDetail({ id }) {
  const [n, setN] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    noticeApi.get(id).then(setN).catch((e) => setError(e.message))
  }, [id])
  if (error) return <ErrorState message={error} />
  if (!n) return <Loading />
  return (
    <article className="notice-article">
      <h2>{n.title}</h2>
      <p className="notice-meta">{fmtDate(n.createdAt)} · 조회 {n.viewCount}</p>
      <div className="notice-content">{n.content}</div>
      <Link to="/store/notices" className="btn btn-outline">목록으로</Link>
    </article>
  )
}

export default function NoticePage() {
  const { id } = useParams()
  const [page, setPage] = useState(0)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const load = useCallback(() => {
    setError('')
    noticeApi.list({ page, size: 10 }).then(setData).catch((e) => setError(e.message))
  }, [page])
  useEffect(() => {
    if (!id) load()
  }, [id, load])

  return (
    <div className="container narrow-page">
      <h1 className="page-title">공지사항</h1>
      {id ? (
        <NoticeDetail id={id} />
      ) : (
        <>
          {error && <ErrorState message={error} onRetry={load} />}
          {!data && !error && <Loading />}
          {data && data.items.length === 0 && <Empty title="공지사항이 없어요" />}
          {data && data.items.length > 0 && (
            <>
              <ul className="board">
                {data.items.map((n) => (
                  <li key={n.id}>
                    <Link to={`/store/notices/${n.id}`}>
                      {n.pinned && <span className="badge badge-NEW">공지</span>}
                      <span className="board-title">{n.title}</span>
                      <span className="board-date">{fmtDate(n.createdAt)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />
            </>
          )}
        </>
      )}
    </div>
  )
}
