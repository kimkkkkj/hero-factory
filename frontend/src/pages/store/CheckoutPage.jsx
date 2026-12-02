import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { fileUrl, orderApi } from '../../api'
import { ErrorState, Loading } from '../../components/common'
import { won } from '../../utils/format'
import Icon from '../../components/Icon'
import { useAuth } from '../../store/auth'
import { toast, useUi } from '../../store/ui'

/** 주문서 → 모의 결제. PaymentGateway(MOCK)가 즉시 승인한다. */
export default function CheckoutPage() {
  const { orderId } = useParams()
  const user = useAuth((s) => s.user)
  const loadCartCount = useUi((s) => s.loadCartCount)
  const navigate = useNavigate()
  const [order, setOrder] = useState(null)
  const [error, setError] = useState('')
  const [agree, setAgree] = useState(false)
  const [paying, setPaying] = useState(false)

  useEffect(() => {
    orderApi
      .get(orderId)
      .then((o) => {
        if (o.status === 'PAID') navigate(`/store/order-complete/${o.id}`, { replace: true })
        setOrder(o)
      })
      .catch((e) => setError(e.message))
  }, [orderId, navigate])

  const pay = async () => {
    setPaying(true)
    try {
      await new Promise((r) => setTimeout(r, 700)) // 결제창 흉내
      await orderApi.pay(order.id)
      loadCartCount()
      navigate(`/store/order-complete/${order.id}`, { replace: true })
    } catch (e) {
      toast(e.message, 'error')
      setPaying(false)
    }
  }

  const cancel = async () => {
    try {
      await orderApi.cancel(order.id)
      toast('주문을 취소했어요.')
      navigate('/store/cart')
    } catch (e) {
      toast(e.message, 'error')
    }
  }

  if (error) return <div className="container"><ErrorState message={error} /></div>
  if (!order) return <div className="container"><Loading /></div>

  return (
    <div className="container narrow-page">
      <h1 className="page-title">주문서</h1>
      <div className="demo-banner" role="note">
        <Icon name="info" size={18} /> 포트폴리오 데모 — 실제 결제되지 않습니다. 결제하기를 누르면 모의 결제로 바로 완료돼요.
      </div>
      <div className="cart-layout">
        <div className="checkout-main">
          <section className="checkout-box">
            <h2>주문 상품 ({order.items.length})</h2>
            <ul className="order-lines">
              {order.items.map((i) => (
                <li key={i.id}>
                  {i.thumbUrl && <img src={fileUrl(i.thumbUrl)} alt="" />}
                  <div>
                    <strong>{i.title}</strong>
                    <span>{i.license === 'COMMERCIAL' ? '상업 라이선스' : '개인 라이선스'} · {i.quantity}개</span>
                  </div>
                  <b>{won(i.unitPrice * i.quantity)}</b>
                </li>
              ))}
            </ul>
          </section>
          <section className="checkout-box">
            <h2>주문자 정보</h2>
            <dl className="kv">
              <div><dt>닉네임</dt><dd>{user?.nickname}</dd></div>
              <div><dt>이메일</dt><dd>{user?.email}</dd></div>
              <div><dt>주문번호</dt><dd>{order.orderNo}</dd></div>
            </dl>
          </section>
          <section className="checkout-box">
            <h2>결제 수단</h2>
            <label className="pay-method">
              <input type="radio" checked readOnly name="pay" />
              <span>
                <strong>모의 결제</strong> (데모 전용, 실제 청구 없음)
              </span>
            </label>
            <p className="field-hint">실서비스에서는 PaymentGateway 구현체를 토스페이먼츠 테스트 모드로 바꿔 연결할 수 있어요.</p>
          </section>
        </div>
        <aside className="summary-box">
          <h2>최종 결제 금액</h2>
          <dl>
            <div><dt>상품 금액</dt><dd>{won(order.totalAmount)}</dd></div>
            <div className="total"><dt>합계</dt><dd>{won(order.totalAmount)}</dd></div>
          </dl>
          <label className="agree">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
            <span>주문 내용을 확인했고, 실제 결제되지 않는 데모임을 이해했어요.</span>
          </label>
          <button type="button" className="btn btn-primary btn-lg btn-block" onClick={pay} disabled={!agree || paying}>
            {paying ? '결제 처리 중…' : `${won(order.totalAmount)} 결제하기`}
          </button>
          <button type="button" className="btn btn-outline btn-block" onClick={cancel} disabled={paying}>
            주문 취소
          </button>
        </aside>
      </div>
    </div>
  )
}
