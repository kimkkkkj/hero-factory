import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { fileUrl, filenameFrom, orderApi, saveBlob, storeApi, subscriptionApi } from '../../api'
import { Empty, ErrorState, Loading } from '../../components/common'
import { CATEGORY_LABEL, fmtDate, fmtDateTime, won } from '../../utils/format'
import Icon from '../../components/Icon'
import Logo from '../../components/Logo'
import Modal from '../../components/Modal'
import { tierLabel, useAuth } from '../../store/auth'
import { toast } from '../../store/ui'
import '../store/store.css'
import './mypage.css'

const TABS = [
  { key: 'info', label: '내 정보' },
  { key: 'subscription', label: '구독 상태' },
  { key: 'orders', label: '구매내역' },
  { key: 'sales', label: '판매내역' },
]
const ORDER_STATUS = { PENDING: '결제 대기', PAID: '결제 완료', CANCELLED: '취소' }
const SALE_STATUS = { PENDING: '승인 대기', ON: '판매 중', HIDDEN: '숨김' }

function Info({ user }) {
  const u = user.usage
  const pct = u?.unlimited ? 100 : Math.round(((u?.remaining ?? 0) / Math.max(1, u?.limit ?? 1)) * 100)
  return (
    <div className="my-cards">
      <section className="my-card">
        <h2>회원 정보</h2>
        <dl className="kv">
          <div><dt>닉네임</dt><dd>{user.nickname}</dd></div>
          <div><dt>이메일</dt><dd>{user.email}</dd></div>
          <div><dt>회원 등급</dt><dd><span className={`tier-pill ${user.tier === 'SUBSCRIBER' ? 'sub' : ''}`}>{tierLabel(user)}</span></dd></div>
          <div><dt>가입일</dt><dd>{fmtDate(user.createdAt)}</dd></div>
        </dl>
      </section>
      <section className="my-card">
        <h2>오늘 남은 생성 횟수</h2>
        <p className="usage-big">
          {u?.unlimited ? '무제한' : <>{u?.remaining}<span>/{u?.limit}회</span></>}
        </p>
        <div className="usage-bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="남은 생성 횟수">
          <span style={{ width: `${pct}%` }} />
        </div>
        <p className="field-hint">매일 자정(한국 시간)에 다시 채워져요. 실패한 생성은 횟수에서 빠져요.</p>
        <div className="my-links">
          <Link to="/create" className="btn btn-primary btn-sm"><Icon name="sparkle" size={14} /> 만들러 가기</Link>
          <Link to="/create/history" className="btn btn-outline btn-sm">내 작업함</Link>
          {user.tier !== 'SUBSCRIBER' && user.role !== 'ADMIN' && <Link to="/store/subscribe" className="btn btn-purple btn-sm">구독하고 횟수 늘리기</Link>}
        </div>
      </section>
    </div>
  )
}

function SubscriptionTab() {
  const refresh = useAuth((s) => s.refresh)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [confirm, setConfirm] = useState(false)
  const load = useCallback(() => {
    setError('')
    subscriptionApi.me().then(setData).catch((e) => setError(e.message))
  }, [])
  useEffect(load, [load])
  const cancel = async () => {
    try {
      setData(await subscriptionApi.cancel())
      refresh()
      setConfirm(false)
      toast('해지 예약했어요. 남은 기간까지는 혜택이 유지돼요.')
    } catch (e) {
      toast(e.message, 'error')
    }
  }
  if (error) return <ErrorState message={error} onRetry={load} />
  if (!data) return <Loading />
  const c = data.current
  return (
    <div className="my-cards single">
      <section className="my-card">
        <h2>구독 상태</h2>
        {c ? (
          <>
            <p className="sub-state">
              <span className="tier-pill sub">{c.plan === 'YEARLY' ? '연간' : '1개월'} 구독</span>
              {c.status === 'CANCELLED' ? ' 해지 예약됨' : ' 이용 중'}
            </p>
            <dl className="kv">
              <div><dt>시작일</dt><dd>{fmtDate(c.startedAt)}</dd></div>
              <div><dt>만료일</dt><dd>{fmtDate(c.endsAt)}</dd></div>
              <div><dt>결제 금액</dt><dd>{won(c.amount)} (모의 결제)</dd></div>
            </dl>
            {c.status === 'ACTIVE' && (
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setConfirm(true)}>구독 해지</button>
            )}
          </>
        ) : (
          <Empty title="구독 중이 아니에요" icon="infinity">
            <Link to="/store/subscribe" className="btn btn-purple btn-sm">요금제 보기</Link>
          </Empty>
        )}
      </section>
      {data.history.length > 0 && (
        <section className="my-card">
          <h2>구독 이력</h2>
          <table className="my-table">
            <thead><tr><th>요금제</th><th>기간</th><th>금액</th><th>상태</th></tr></thead>
            <tbody>
              {data.history.map((h) => (
                <tr key={h.id}>
                  <td>{h.plan === 'YEARLY' ? '연간' : '1개월'}</td>
                  <td>{fmtDate(h.startedAt)} ~ {fmtDate(h.endsAt)}</td>
                  <td>{won(h.amount)}</td>
                  <td>{{ ACTIVE: '이용 중', CANCELLED: '해지 예약', EXPIRED: '만료' }[h.status]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
      <Modal open={confirm} onClose={() => setConfirm(false)} title="구독을 해지할까요?" size="sm" footer={<><button type="button" className="btn btn-outline" onClick={() => setConfirm(false)}>유지하기</button><button type="button" className="btn btn-danger" onClick={cancel}>해지</button></>}>
        <p>만료일까지는 혜택이 유지되고, 그 뒤 일반회원으로 바뀌어요.</p>
      </Modal>
    </div>
  )
}

function OrdersTab() {
  const [orders, setOrders] = useState(null)
  const [error, setError] = useState('')
  const load = useCallback(() => {
    setError('')
    orderApi.list().then(setOrders).catch((e) => setError(e.message))
  }, [])
  useEffect(load, [load])
  const download = async (productId) => {
    try {
      const res = await storeApi.download(productId)
      saveBlob(res.data, filenameFrom(res, `herofactory-product-${productId}.png`))
    } catch (e) {
      toast(e.message, 'error')
    }
  }
  if (error) return <ErrorState message={error} onRetry={load} />
  if (!orders) return <Loading />
  if (!orders.length) return <Empty title="구매내역이 없어요" icon="cart"><Link to="/store" className="btn btn-dark btn-sm">쇼핑하러 가기</Link></Empty>
  return (
    <ul className="order-history">
      {orders.map((o) => (
        <li key={o.id} className="my-card">
          <div className="oh-head">
            <div>
              <strong>{fmtDateTime(o.createdAt)}</strong>
              <span>주문번호 {o.orderNo}</span>
            </div>
            <span className={`status-pill ${o.status === 'PAID' ? 'ok' : ''}`}>{ORDER_STATUS[o.status]}</span>
          </div>
          <ul className="order-lines">
            {o.items.map((i) => (
              <li key={i.id}>
                {i.thumbUrl && <img src={fileUrl(i.thumbUrl)} alt="" />}
                <div>
                  <Link to={`/store/products/${i.productId}`}><strong>{i.title}</strong></Link>
                  <span>{i.license === 'COMMERCIAL' ? '상업' : '개인'} 라이선스 · {i.quantity}개 · {won(i.unitPrice * i.quantity)}</span>
                </div>
                {o.status === 'PAID' && (
                  <button type="button" className="btn btn-sm btn-primary" onClick={() => download(i.productId)}>
                    <Icon name="download" size={14} /> 다운로드
                  </button>
                )}
                {o.status === 'PENDING' && <Link to={`/store/checkout/${o.id}`} className="btn btn-sm btn-outline">결제하기</Link>}
              </li>
            ))}
          </ul>
          <p className="oh-total">합계 <strong>{won(o.totalAmount)}</strong></p>
        </li>
      ))}
    </ul>
  )
}

function SalesTab() {
  const [list, setList] = useState(null)
  const [error, setError] = useState('')
  const load = useCallback(() => {
    setError('')
    storeApi.mySales().then(setList).catch((e) => setError(e.message))
  }, [])
  useEffect(load, [load])
  if (error) return <ErrorState message={error} onRetry={load} />
  if (!list) return <Loading />
  if (!list.length)
    return (
      <Empty title="판매 등록한 상품이 없어요" icon="store">
        <Link to="/store/sell" className="btn btn-dark btn-sm">판매 등록하기</Link>
      </Empty>
    )
  return (
    <div className="my-card">
      <table className="my-table">
        <thead><tr><th>상품</th><th>카테고리</th><th>가격</th><th>상태</th><th>판매</th><th>조회</th></tr></thead>
        <tbody>
          {list.map((p) => (
            <tr key={p.id}>
              <td>
                <Link to={`/store/products/${p.id}`} className="sale-title">
                  {p.thumbUrl && <img src={fileUrl(p.thumbUrl)} alt="" />}
                  {p.title}
                </Link>
              </td>
              <td>{CATEGORY_LABEL[p.category]}</td>
              <td>{won(p.price)}</td>
              <td><span className={`status-pill ${p.status === 'ON' ? 'ok' : ''}`}>{SALE_STATUS[p.status]}</span></td>
              <td>{p.salesCount}</td>
              <td>{p.viewCount}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function MyPage() {
  const user = useAuth((s) => s.user)
  const refresh = useAuth((s) => s.refresh)
  const logout = useAuth((s) => s.logout)
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const tab = TABS.some((t) => t.key === params.get('tab')) ? params.get('tab') : 'info'

  useEffect(() => {
    refresh()
  }, [refresh])

  if (!user) return <Loading />

  return (
    <div className="mypage">
      <header className="my-header">
        <div className="container my-header-row">
          <Logo tone="dark" height={22} />
          <nav>
            <Link to="/create">생성하기</Link>
            <Link to="/store">스토어</Link>
            {user.role === 'ADMIN' && <Link to="/admin">관리자</Link>}
            <button type="button" onClick={() => { logout(); navigate('/') }}>로그아웃</button>
          </nav>
        </div>
      </header>
      <main className="container my-main">
        <div className="my-hello">
          <span className="my-avatar" aria-hidden>{user.nickname.slice(0, 1)}</span>
          <div>
            <h1>{user.nickname}님</h1>
            <p>{tierLabel(user)} · {user.email}</p>
          </div>
        </div>
        <div className="my-tabs" role="tablist" aria-label="마이페이지">
          {TABS.map((t) => (
            <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} onClick={() => setParams({ tab: t.key })}>
              {t.label}
            </button>
          ))}
        </div>
        <div role="tabpanel">
          {tab === 'info' && <Info user={user} />}
          {tab === 'subscription' && <SubscriptionTab />}
          {tab === 'orders' && <OrdersTab />}
          {tab === 'sales' && <SalesTab />}
        </div>
      </main>
    </div>
  )
}
