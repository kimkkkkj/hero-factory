import { useCallback, useEffect, useState } from 'react'
import { inquiryApi } from '../../api'
import { Empty, ErrorState, Loading } from '../../components/common'
import { fmtDate } from '../../utils/format'
import { toast } from '../../store/ui'

/** 1:1 고객문의 게시판: 내 문의 목록 + 작성 + (답변 전) 삭제. */
export default function InquiryPage() {
  const [list, setList] = useState(null)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ title: '', content: '' })
  const [open, setOpen] = useState(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(() => {
    setError('')
    inquiryApi.mine().then(setList).catch((e) => setError(e.message))
  }, [])
  useEffect(load, [load])

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      await inquiryApi.create(form)
      setForm({ title: '', content: '' })
      toast('문의를 등록했어요. 답변이 달리면 알림으로 알려 드려요.', 'success')
      load()
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  const remove = async (id) => {
    try {
      await inquiryApi.remove(id)
      toast('문의를 삭제했어요.')
      load()
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  return (
    <div className="container narrow-page">
      <h1 className="page-title">고객문의</h1>
      <p className="page-sub">궁금한 점을 남겨 주시면 관리자가 답변해 드려요.</p>
      <form className="inquiry-form" onSubmit={submit}>
        <div className="field">
          <label htmlFor="iq-title">제목</label>
          <input id="iq-title" className="input" maxLength={120} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </div>
        <div className="field">
          <label htmlFor="iq-content">문의 내용</label>
          <textarea id="iq-content" className="textarea" maxLength={3000} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} />
        </div>
        <button type="submit" className="btn btn-dark" disabled={busy || !form.title.trim() || !form.content.trim()}>
          문의 등록
        </button>
      </form>

      <h2 className="sub-title">내 문의</h2>
      {error && <ErrorState message={error} onRetry={load} />}
      {!list && !error && <Loading />}
      {list && list.length === 0 && <Empty title="아직 남긴 문의가 없어요" icon="info" />}
      {list && list.length > 0 && (
        <ul className="board">
          {list.map((q) => (
            <li key={q.id}>
              <button type="button" className="board-row" aria-expanded={open === q.id} onClick={() => setOpen(open === q.id ? null : q.id)}>
                <span className={`status-pill ${q.status === 'ANSWERED' ? 'ok' : ''}`}>{q.status === 'ANSWERED' ? '답변완료' : '답변대기'}</span>
                <span className="board-title">{q.title}</span>
                <span className="board-date">{fmtDate(q.createdAt)}</span>
              </button>
              {open === q.id && (
                <div className="board-detail">
                  <p>{q.content}</p>
                  {q.answer ? (
                    <p className="inq-answer">
                      <strong>관리자 답변</strong> ({fmtDate(q.answeredAt)})<br />
                      {q.answer}
                    </p>
                  ) : (
                    <button type="button" className="btn btn-sm btn-outline" onClick={() => remove(q.id)}>삭제</button>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
