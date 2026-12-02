import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { cartApi, fileUrl, filenameFrom, inquiryApi, orderApi, saveBlob, storeApi } from '../../api'
import { Empty, ErrorState, Loading } from '../../components/common'
import { CATEGORY_LABEL, fmtDate, won } from '../../utils/format'
import Icon from '../../components/Icon'
import { useAuth } from '../../store/auth'
import { toast, useUi } from '../../store/ui'

function Stars({ value }) {
  return (
    <span className="stars" aria-label={`별점 ${value}점`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Icon key={n} name="star" size={14} fill={n <= Math.round(value) ? 'currentColor' : 'none'} />
      ))}
    </span>
  )
}

function Reviews({ product, onChange }) {
  const [list, setList] = useState(null)
  const [form, setForm] = useState({ rating: 5, content: '' })
  const load = useCallback(() => storeApi.reviews(product.id).then(setList).catch(() => setList([])), [product.id])
  useEffect(() => {
    load()
  }, [load])
  const submit = async (e) => {
    e.preventDefault()
    try {
      await storeApi.addReview(product.id, form)
      setForm({ rating: 5, content: '' })
      toast('리뷰를 남겼어요.', 'success')
      load()
      onChange()
    } catch (err) {
      toast(err.message, 'error')
    }
  }
  return (
    <div className="tab-body">
      {product.purchased && (
        <form className="review-form" onSubmit={submit}>
          <label>
            별점
            <select className="select" value={form.rating} onChange={(e) => setForm({ ...form, rating: Number(e.target.value) })}>
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>{'★'.repeat(n)}</option>
              ))}
            </select>
          </label>
          <textarea className="textarea" maxLength={500} placeholder="리소스는 어떠셨나요?" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} aria-label="리뷰 내용" />
          <button type="submit" className="btn btn-dark" disabled={!form.content.trim()}>리뷰 등록</button>
        </form>
      )}
      {!list && <Loading />}
      {list && list.length === 0 && <Empty title="아직 리뷰가 없어요" icon="star">{!product.purchased && <p>구매한 회원만 리뷰를 남길 수 있어요.</p>}</Empty>}
      {list && list.length > 0 && (
        <ul className="review-list">
          {list.map((r) => (
            <li key={r.id}>
              <div className="review-top">
                <Stars value={r.rating} /> <strong>{r.nickname}</strong> <span>{fmtDate(r.createdAt)}</span>
              </div>
              <p>{r.content}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function ProductInquiries({ productId }) {
  const user = useAuth((s) => s.user)
  const [list, setList] = useState(null)
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ title: '', content: '' })
  const load = useCallback(() => storeApi.productInquiries(productId).then(setList).catch(() => setList([])), [productId])
  useEffect(() => {
    load()
  }, [load])
  const submit = async (e) => {
    e.preventDefault()
    try {
      await inquiryApi.create({ ...form, productId })
      setForm({ title: '', content: '' })
      setOpen(false)
      toast('문의를 남겼어요. 답변이 오면 알림으로 알려 드려요.', 'success')
      load()
    } catch (err) {
      toast(err.message, 'error')
    }
  }
  return (
    <div className="tab-body">
      <div className="inq-head">
        <p>상품에 대해 궁금한 점을 남겨 주세요. 문의 내용은 작성자와 관리자만 볼 수 있어요.</p>
        {user ? (
          <button type="button" className="btn btn-sm btn-outline" onClick={() => setOpen((v) => !v)}>문의하기</button>
        ) : (
          <Link to="/login" className="btn btn-sm btn-outline">로그인 후 문의</Link>
        )}
      </div>
      {open && (
        <form className="review-form" onSubmit={submit}>
          <input className="input" placeholder="제목" maxLength={120} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} aria-label="문의 제목" />
          <textarea className="textarea" placeholder="문의 내용" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} aria-label="문의 내용" />
          <button type="submit" className="btn btn-dark" disabled={!form.title.trim() || !form.content.trim()}>등록</button>
        </form>
      )}
      {!list && <Loading />}
      {list && list.length === 0 && <Empty title="등록된 문의가 없어요" icon="info" />}
      {list && list.length > 0 && (
        <ul className="review-list">
          {list.map((q) => (
            <li key={q.id}>
              <div className="review-top">
                <span className={`status-pill ${q.status === 'ANSWERED' ? 'ok' : ''}`}>{q.status === 'ANSWERED' ? '답변완료' : '답변대기'}</span>
                <strong>{q.title}</strong> <span>{q.nickname} · {fmtDate(q.createdAt)}</span>
              </div>
              <p>{q.content}</p>
              {q.answer && <p className="inq-answer">↳ {q.answer}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default function ProductDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const user = useAuth((s) => s.user)
  const setCartCount = useUi((s) => s.setCartCount)
  const [p, setP] = useState(null)
  const [error, setError] = useState(null)
  const [img, setImg] = useState(0)
  const [license, setLicense] = useState('')
  const [qty, setQty] = useState(1)
  const [tab, setTab] = useState('desc')
  const [busy, setBusy] = useState(false)

  const load = useCallback(() => {
    setError(null)
    storeApi
      .product(id)
      .then((d) => {
        setP(d)
        setImg(0)
      })
      .catch(setError)
  }, [id])
  useEffect(load, [load])

  if (error) return <div className="container"><ErrorState message={error.status === 404 ? '판매 중이 아니거나 없는 상품이에요.' : error.message} onRetry={load} /></div>
  if (!p) return <div className="container"><Loading /></div>

  const option = p.licenses.find((l) => l.key === license)
  const total = (option?.price || 0) * qty

  const requireOption = () => {
    if (!user) {
      navigate(`/login?next=/store/products/${p.id}`)
      return false
    }
    if (!option) {
      toast('[필수] 옵션을 선택해 주세요.', 'error')
      document.getElementById('license-select')?.focus()
      return false
    }
    return true
  }

  const addCart = async () => {
    if (!requireOption()) return
    setBusy(true)
    try {
      const cart = await cartApi.add({ productId: p.id, license, quantity: qty })
      setCartCount(cart.count)
      toast('장바구니에 담았어요.', 'success')
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  const buyNow = async () => {
    if (!requireOption()) return
    setBusy(true)
    try {
      const order = await orderApi.create([{ productId: p.id, license, quantity: qty }])
      navigate(`/store/checkout/${order.id}`)
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  const download = async () => {
    try {
      const res = await storeApi.download(p.id)
      saveBlob(res.data, filenameFrom(res, `herofactory-product-${p.id}.png`))
    } catch (e) {
      toast(e.message, 'error')
    }
  }

  const images = p.images.length ? p.images : [null]

  return (
    <div className="container product-detail">
      <nav className="crumbs" aria-label="경로">
        <Link to="/store">홈</Link> / <Link to={`/store/products?category=${p.category}`}>{CATEGORY_LABEL[p.category]}</Link>
      </nav>
      {p.status !== 'ON' && <p className="demo-note">이 상품은 {p.status === 'PENDING' ? '관리자 승인 대기 중' : '숨김 상태'}이라 판매자·관리자에게만 보여요.</p>}
      <div className="pd-grid">
        <div className="pd-gallery">
          <div className="pd-main">{images[img] ? <img src={fileUrl(images[img])} alt={`${p.title} 이미지 ${img + 1}`} /> : <div className="skeleton" />}</div>
          <ul className="pd-thumbs">
            {images.slice(0, 4).map((src, i) => (
              <li key={i}>
                <button type="button" className={i === img ? 'active' : ''} onClick={() => setImg(i)} aria-label={`${i + 1}번째 이미지 보기`}>
                  {src && <img src={fileUrl(`${src}?thumb=1`)} alt="" />}
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="pd-info">
          <div className="pd-badges">
            {p.badges.map((b) => (
              <span key={b} className={`badge badge-${b}`}>{b}</span>
            ))}
          </div>
          <h1>{p.title}</h1>
          {p.summary && <p className="pd-summary">{p.summary}</p>}
          <p className="pd-rating">
            <Stars value={p.rating} /> {p.rating.toFixed(1)} · 리뷰 {p.reviewCount} · 판매자 {p.sellerNickname}
          </p>
          <div className="pd-price">
            {p.discountRate > 0 && <span className="pd-rate">{p.discountRate}%</span>}
            <strong>{won(p.price)}</strong>
            {p.discountRate > 0 && <del>{won(p.listPrice)}</del>}
          </div>
          <table className="pd-table">
            <tbody>
              <tr><th>라이선스</th><td>{p.licenses.map((l) => l.label).join(' / ')}</td></tr>
              <tr><th>파일크기</th><td>{p.fileSize || '-'}</td></tr>
              <tr><th>최신버전</th><td>{p.version || '-'}</td></tr>
              <tr><th>최신릴리즈날짜</th><td>{fmtDate(p.releasedAt)}</td></tr>
            </tbody>
          </table>

          {p.canDownload ? (
            <div className="pd-owned">
              <p>{p.purchased ? '구매한 상품이에요.' : p.mine ? '내가 등록한 상품이에요.' : '구독 회원은 바로 내려받을 수 있어요.'}</p>
              <button type="button" className="btn btn-primary btn-lg btn-block" onClick={download}>
                <Icon name="download" size={18} /> 다운로드
              </button>
            </div>
          ) : null}

          <label className="pd-option">
            <span className="sr-only">옵션</span>
            <select id="license-select" className="select" value={license} onChange={(e) => setLicense(e.target.value)}>
              <option value="">- [필수] 옵션을 선택해 주세요 -</option>
              {p.licenses.map((l) => (
                <option key={l.key} value={l.key}>
                  {l.label} ({won(l.price)})
                </option>
              ))}
            </select>
          </label>
          {option && (
            <div className="pd-selected">
              <span>{option.label}</span>
              <div className="qty" role="group" aria-label="수량">
                <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="수량 빼기"><Icon name="minus" size={14} /></button>
                <output aria-live="polite">{qty}</output>
                <button type="button" onClick={() => setQty((q) => Math.min(10, q + 1))} aria-label="수량 더하기"><Icon name="plus" size={14} /></button>
              </div>
              <strong>{won(option.price * qty)}</strong>
            </div>
          )}
          <div className="pd-total">
            <span>총 상품금액</span>
            <strong>{won(total)}</strong>
          </div>
          <div className="pd-actions">
            <button type="button" className="btn btn-outline btn-lg" onClick={addCart} disabled={busy || p.status !== 'ON'}>
              <Icon name="cart" size={18} /> 장바구니
            </button>
            <button type="button" className="btn btn-dark btn-lg" onClick={buyNow} disabled={busy || p.status !== 'ON'}>
              바로구매
            </button>
          </div>
          <p className="demo-note">포트폴리오 데모 — 실제 결제되지 않습니다</p>
        </div>
      </div>

      <div className="pd-tabs" role="tablist" aria-label="상품 정보">
        {[
          ['desc', '상세 설명'],
          ['review', `리뷰 (${p.reviewCount})`],
          ['qna', '문의'],
        ].map(([k, label]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>
            {label}
          </button>
        ))}
      </div>
      {tab === 'desc' && (
        <div className="tab-body pd-desc">
          <p>{p.description}</p>
          {p.images.map((src, i) => (
            <img key={i} src={fileUrl(src)} alt={`${p.title} 상세 이미지 ${i + 1}`} loading="lazy" />
          ))}
        </div>
      )}
      {tab === 'review' && <Reviews product={p} onChange={load} />}
      {tab === 'qna' && <ProductInquiries productId={p.id} />}
    </div>
  )
}
