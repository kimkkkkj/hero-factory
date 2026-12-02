import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { generationApi, storeApi } from '../../api'
import { AuthImage, Empty, Loading } from '../../components/common'
import { MODE_LABEL } from '../../utils/format'
import { toast } from '../../store/ui'
import { CATEGORIES } from '../../utils/format'

const MODE_TO_CATEGORY = { OBJECT: 'CHARACTER', SPRITE: 'SPRITE', UI: 'UI', ANIMATION: 'ANIMATION' }

/** 판매 등록: 내 작업함의 완성된 결과를 상품으로(제목·설명·카테고리·가격·라이선스). 관리자 승인 후 노출. */
export default function SellPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [items, setItems] = useState(null)
  const [genId, setGenId] = useState(Number(params.get('generationId')) || null)
  const [form, setForm] = useState({ title: '', summary: '', description: '', category: 'CHARACTER', price: 3000, licenses: ['PERSONAL', 'COMMERCIAL'] })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    generationApi
      .list({ page: 0, size: 60 })
      .then((d) => setItems(d.items.filter((g) => g.status === 'SUCCEEDED')))
      .catch(() => setItems([]))
  }, [])

  const selected = items?.find((g) => g.id === genId)
  useEffect(() => {
    if (selected) setForm((f) => ({ ...f, category: MODE_TO_CATEGORY[selected.mode], title: f.title || selected.prompt.slice(0, 40) }))
  }, [selected])

  const toggleLicense = (l) =>
    setForm((f) => ({ ...f, licenses: f.licenses.includes(l) ? f.licenses.filter((x) => x !== l) : [...f.licenses, l] }))

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (!genId) return setError('등록할 결과를 골라 주세요.')
    if (!form.title.trim()) return setError('상품명을 입력해 주세요.')
    if (!form.licenses.length) return setError('라이선스를 하나 이상 골라 주세요.')
    setBusy(true)
    try {
      const p = await storeApi.register({ ...form, price: Number(form.price), generationId: genId })
      toast('판매 등록을 신청했어요. 관리자 승인 후 상점에 노출돼요.', 'success')
      navigate(`/store/products/${p.id}`)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="container narrow-page">
      <h1 className="page-title">판매 등록</h1>
      <p className="page-sub">내가 만든 결과를 상품으로 등록해요. 관리자 승인 후 상점에 노출됩니다.</p>
      {!items && <Loading />}
      {items && items.length === 0 && (
        <Empty title="등록할 수 있는 결과가 없어요" icon="image">
          <Link to="/create" className="btn btn-primary btn-sm">먼저 리소스 만들기</Link>
        </Empty>
      )}
      {items && items.length > 0 && (
        <form className="sell-form" onSubmit={submit}>
          <fieldset>
            <legend>1. 결과 선택</legend>
            <ul className="sell-picker" role="radiogroup" aria-label="등록할 결과">
              {items.map((g) => (
                <li key={g.id}>
                  <button type="button" role="radio" aria-checked={genId === g.id} onClick={() => setGenId(g.id)} title={g.prompt}>
                    <AuthImage id={g.id} variant="thumb" alt={g.prompt} />
                    <span>{MODE_LABEL[g.mode]}</span>
                  </button>
                </li>
              ))}
            </ul>
          </fieldset>
          <fieldset>
            <legend>2. 상품 정보</legend>
            <div className="field">
              <label htmlFor="sell-title">상품명</label>
              <input id="sell-title" className="input" maxLength={60} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="sell-summary">한 줄 소개</label>
              <input id="sell-summary" className="input" maxLength={120} value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="sell-desc">상세 설명</label>
              <textarea id="sell-desc" className="textarea" maxLength={3000} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="비워 두면 생성에 쓴 프롬프트가 들어가요." />
            </div>
            <div className="sell-row">
              <div className="field">
                <label htmlFor="sell-cat">카테고리</label>
                <select id="sell-cat" className="select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  {CATEGORIES.map((c) => (
                    <option key={c.key} value={c.key}>{c.label}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="sell-price">가격(원, 개인 라이선스 기준)</label>
                <input id="sell-price" className="input" type="number" min="0" max="1000000" step="100" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
              </div>
            </div>
            <div className="field">
              <span className="label-like">라이선스</span>
              <div className="check-row">
                <label><input type="checkbox" checked={form.licenses.includes('PERSONAL')} onChange={() => toggleLicense('PERSONAL')} /> 개인 라이선스</label>
                <label><input type="checkbox" checked={form.licenses.includes('COMMERCIAL')} onChange={() => toggleLicense('COMMERCIAL')} /> 상업 라이선스 (가격 ×2)</label>
              </div>
            </div>
          </fieldset>
          {error && <p className="field-error" role="alert">{error}</p>}
          <button type="submit" className="btn btn-dark btn-lg" disabled={busy}>
            {busy ? '등록 중…' : '판매 등록 신청'}
          </button>
        </form>
      )}
    </div>
  )
}
