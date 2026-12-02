import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { cartApi, fileUrl, orderApi } from '../../api'
import { Empty, ErrorState, Loading } from '../../components/common'
import { CATEGORY_LABEL, won } from '../../utils/format'
import Icon from '../../components/Icon'
import { toast, useUi } from '../../store/ui'

export default function CartPage() {
  const [cart, setCart] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const setCartCount = useUi((s) => s.setCartCount)
  const navigate = useNavigate()

  const apply = useCallback(
    (c) => {
      setCart(c)
      setCartCount(c.count)
    },
    [setCartCount],
  )
  const load = useCallback(() => {
    setError('')
    cartApi.list().then(apply).catch((e) => setError(e.message))
  }, [apply])
  useEffect(load, [load])

  const change = async (fn) => {
    try {
      apply(await fn())
    } catch (e) {
      toast(e.message, 'error')
    }
  }

  const order = async () => {
    const items = cart.items.filter((i) => i.available).map((i) => ({ productId: i.productId, license: i.license, quantity: i.quantity }))
    if (!items.length) return
    setBusy(true)
    try {
      const o = await orderApi.create(items)
      navigate(`/store/checkout/${o.id}`)
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="container narrow-page">
      <h1 className="page-title">장바구니</h1>
      {error && <ErrorState message={error} onRetry={load} />}
      {!cart && !error && <Loading />}
      {cart && cart.items.length === 0 && (
        <Empty title="장바구니가 비어 있어요" icon="cart">
          <Link to="/store" className="btn btn-dark btn-sm">쇼핑 계속하기</Link>
        </Empty>
      )}
      {cart && cart.items.length > 0 && (
        <div className="cart-layout">
          <ul className="cart-list">
            {cart.items.map((i) => (
              <li key={i.id} className={`cart-item ${i.available ? '' : 'unavailable'}`}>
                <Link to={`/store/products/${i.productId}`} className="cart-thumb">
                  {i.thumbUrl && <img src={fileUrl(i.thumbUrl)} alt="" />}
                </Link>
                <div className="cart-info">
                  <span className="cart-cat">{CATEGORY_LABEL[i.category]}</span>
                  <Link to={`/store/products/${i.productId}`} className="cart-title">{i.title}</Link>
                  <span className="cart-opt">옵션: {i.licenseLabel} · {won(i.unitPrice)}</span>
                  {!i.available && <span className="field-error">판매가 중지된 상품이에요.</span>}
                </div>
                <div className="qty" role="group" aria-label={`${i.title} 수량`}>
                  <button type="button" onClick={() => change(() => cartApi.update(i.id, Math.max(1, i.quantity - 1)))} aria-label="수량 빼기" disabled={i.quantity <= 1}><Icon name="minus" size={14} /></button>
                  <output>{i.quantity}</output>
                  <button type="button" onClick={() => change(() => cartApi.update(i.id, Math.min(10, i.quantity + 1)))} aria-label="수량 더하기" disabled={i.quantity >= 10}><Icon name="plus" size={14} /></button>
                </div>
                <strong className="cart-line">{won(i.lineTotal)}</strong>
                <button type="button" className="icon-btn cart-del" onClick={() => change(() => cartApi.remove(i.id))} aria-label={`${i.title} 삭제`}>
                  <Icon name="close" size={18} />
                </button>
              </li>
            ))}
          </ul>
          <aside className="summary-box">
            <h2>결제 예정 금액</h2>
            <dl>
              <div><dt>상품 금액</dt><dd>{won(cart.totalAmount)}</dd></div>
              <div><dt>할인</dt><dd>{won(0)}</dd></div>
              <div className="total"><dt>합계</dt><dd>{won(cart.totalAmount)}</dd></div>
            </dl>
            <button type="button" className="btn btn-dark btn-lg btn-block" onClick={order} disabled={busy || !cart.items.some((x) => x.available)}>
              주문하기
            </button>
            <p className="demo-note">포트폴리오 데모 — 실제 결제되지 않습니다</p>
          </aside>
        </div>
      )}
    </div>
  )
}
