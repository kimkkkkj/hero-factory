import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { subscriptionApi } from '../../api'
import { fmtDate, won } from '../../utils/format'
import Icon from '../../components/Icon'
import Modal from '../../components/Modal'
import { useAuth } from '../../store/auth'
import { toast } from '../../store/ui'

const FALLBACK = [
  { plan: 'YEARLY', name: '연간', monthlyPrice: 11000, totalPrice: 132000, billing: '1년 단위 결제', discountRate: 56 },
  { plan: 'MONTHLY', name: '1개월', monthlyPrice: 25000, totalPrice: 25000, billing: '매월 결제', discountRate: 0 },
]

export default function SubscribePage() {
  const user = useAuth((s) => s.user)
  const refresh = useAuth((s) => s.refresh)
  const navigate = useNavigate()
  const [plans, setPlans] = useState(FALLBACK)
  const [selected, setSelected] = useState('YEARLY')
  const [mine, setMine] = useState(null)
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    subscriptionApi.plans().then(setPlans).catch(() => {})
  }, [])
  useEffect(() => {
    if (user) subscriptionApi.me().then(setMine).catch(() => {})
  }, [user])

  const plan = plans.find((p) => p.plan === selected)

  const subscribe = async () => {
    setBusy(true)
    try {
      setMine(await subscriptionApi.subscribe(selected))
      await refresh()
      setConfirm(false)
      toast('구독이 시작되었어요! 생성 횟수가 확대되었어요.', 'success')
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  const start = () => {
    if (!user) return navigate('/login?next=/store/subscribe')
    setConfirm(true)
  }

  return (
    <div className="container subscribe-page">
      <div className="sub-hero">
        <div className="infinity" aria-hidden>
          <Icon name="infinity" size={96} stroke={1.6} />
        </div>
        <h1>모든 기능을 무제한으로 즐겨보세요!</h1>
        <p>원하시는 요금제를 선택하세요</p>
      </div>

      {mine?.current && (
        <div className="sub-current" role="status">
          <Icon name="check" size={18} /> 현재 <strong>{mine.current.plan === 'YEARLY' ? '연간' : '1개월'}</strong> 구독 중 · {fmtDate(mine.current.endsAt)}까지
          {mine.current.status === 'CANCELLED' && ' (해지 예약됨)'} · <Link to="/mypage">마이페이지에서 관리</Link>
        </div>
      )}

      <div className="plan-grid" role="radiogroup" aria-label="요금제">
        {plans.map((p) => (
          <button key={p.plan} type="button" role="radio" aria-checked={selected === p.plan} className="plan-card" onClick={() => setSelected(p.plan)}>
            {p.discountRate > 0 && <span className="plan-off">-{p.discountRate}%</span>}
            <span className="plan-name">{p.name}</span>
            <span className="plan-price">
              <strong>{won(p.monthlyPrice)}</strong>/월
            </span>
            <span className="plan-bill">{p.plan === 'YEARLY' ? `${won(p.totalPrice)}/1년 결제` : p.billing}</span>
            <span className="plan-check" aria-hidden>
              <Icon name="check" size={16} stroke={2.4} />
            </span>
          </button>
        ))}
      </div>

      <div className="sub-cta">
        <button type="button" className="btn btn-purple btn-lg" onClick={start} disabled={!!mine?.current}>
          {mine?.current ? '이미 구독 중이에요' : `${plan?.name} 요금제로 구독하기`}
        </button>
        <p className="demo-note">포트폴리오 데모 — 실제 결제되지 않습니다</p>
      </div>

      <section className="membership" aria-labelledby="mem-title">
        <h2 id="mem-title">멤버십 안내</h2>
        <ul>
          <li>
            <Icon name="star" size={28} stroke={1.6} />
            <div>
              <strong>프리미엄 리소스 접근</strong>
              <p>구독 회원 전용 고품질 리소스, 신규 리소스 우선 이용</p>
            </div>
          </li>
          <li>
            <Icon name="download" size={28} stroke={1.6} />
            <div>
              <strong>무제한 다운로드</strong>
              <p>구독 기간 동안 상점 리소스를 자유롭게 다운로드</p>
            </div>
          </li>
          <li>
            <Icon name="sparkle" size={28} stroke={1.6} />
            <div>
              <strong>생성 횟수 확대</strong>
              <p>하루 AI 생성 횟수를 일반회원보다 넉넉하게 (서비스 보호를 위한 하루 상한은 있어요)</p>
            </div>
          </li>
        </ul>
      </section>

      <Modal
        open={confirm}
        onClose={() => setConfirm(false)}
        title="구독 결제"
        size="sm"
        footer={
          <>
            <button type="button" className="btn btn-outline" onClick={() => setConfirm(false)}>취소</button>
            <button type="button" className="btn btn-purple" onClick={subscribe} disabled={busy}>
              {busy ? '처리 중…' : `${won(plan?.totalPrice)} 모의 결제`}
            </button>
          </>
        }
      >
        <p>
          <strong>{plan?.name}</strong> 요금제 ({plan?.plan === 'YEARLY' ? `${won(plan?.totalPrice)}/1년` : `${won(plan?.monthlyPrice)}/월`})
        </p>
        <p className="demo-note" style={{ marginTop: 12 }}>포트폴리오 데모 — 실제 결제되지 않습니다</p>
      </Modal>
    </div>
  )
}
