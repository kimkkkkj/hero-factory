import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { orderApi } from '../../api'
import { ErrorState, Loading } from '../../components/common'
import { fmtDateTime, won } from '../../utils/format'
import Icon from '../../components/Icon'

export default function OrderCompletePage() {
  const { orderId } = useParams()
  const [order, setOrder] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    orderApi.get(orderId).then(setOrder).catch((e) => setError(e.message))
  }, [orderId])
  if (error) return <div className="container"><ErrorState message={error} /></div>
  if (!order) return <div className="container"><Loading /></div>
  return (
    <div className="container narrow-page complete-page">
      <div className="complete-icon" aria-hidden>
        <Icon name="check" size={40} stroke={2.4} />
      </div>
      <h1 className="page-title">주문이 완료되었어요</h1>
      <p className="complete-sub">마이페이지 구매내역에서 바로 내려받을 수 있어요.</p>
      <dl className="kv complete-kv">
        <div><dt>주문번호</dt><dd>{order.orderNo}</dd></div>
        <div><dt>결제 금액</dt><dd>{won(order.totalAmount)}</dd></div>
        <div><dt>결제 수단</dt><dd>모의 결제 (실제 청구 없음)</dd></div>
        <div><dt>결제 일시</dt><dd>{fmtDateTime(order.paidAt)}</dd></div>
      </dl>
      <div className="complete-actions">
        <Link to="/mypage?tab=orders" className="btn btn-dark btn-lg">구매내역에서 다운로드</Link>
        <Link to="/store" className="btn btn-outline btn-lg">쇼핑 계속하기</Link>
      </div>
    </div>
  )
}
