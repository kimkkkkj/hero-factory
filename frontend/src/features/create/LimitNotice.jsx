import { useEffect, useState } from 'react'
import Notice from './Notice'

// 하루 한도 안내(서버 코드별). 다시 채워지는 시각은 아래 카드에서 남은 시간으로 보여 준다
const TEXT = {
  LIMIT_USER: { title: '오늘 생성 횟수를 모두 사용했습니다', lines: ['실패한 생성은 횟수에 포함되지 않습니다.'] },
  LIMIT_IP: { title: '이 네트워크의 생성 횟수를 모두 사용했습니다', lines: ['같은 네트워크에서는 하루에 만들 수 있는 횟수가 정해져 있습니다.'] },
  LIMIT_GLOBAL: { title: '오늘 준비된 생성량이 모두 소진되었습니다', lines: ['포트폴리오 데모라 하루 생성량을 제한하고 있습니다.'] },
}

/** 한국 시간 자정까지 남은 시간: '5시간 12분' (브라우저 시간대와 상관없이) */
function untilKstMidnight() {
  const day = 24 * 60 * 60 * 1000
  const kst = Date.now() + 9 * 60 * 60 * 1000
  const m = Math.max(1, Math.ceil((day - (kst % day)) / 60000))
  const h = Math.floor(m / 60)
  return h > 0 ? `${h}시간 ${m % 60}분` : `${m}분`
}

function Hourglass() {
  return (
    <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6.5 3h11M6.5 21h11" />
      <path d="M7.5 3v2.6a4.5 4.5 0 0 0 1.6 3.4L12 11.5l2.9-2.5a4.5 4.5 0 0 0 1.6-3.4V3" />
      <path d="M7.5 21v-2.6a4.5 4.5 0 0 1 1.6-3.4L12 12.5l2.9 2.5a4.5 4.5 0 0 1 1.6 3.4V21" />
      <path d="M9.6 19h4.8" fill="currentColor" />
    </svg>
  )
}

/**
 * 하루 한도에 걸렸을 때: 모래시계 그림 + 제목 · 한 줄 설명 + 카드(오늘 쓴 횟수 막대 · 다시 채워지기까지 남은 시간).
 * usage: 회원 한도일 때 { limit } (한도에 걸렸으니 막대는 꽉 찬다. 없으면 남은 시간만)
 */
export default function LimitNotice({ code, usage, onClose }) {
  const open = !!code
  const text = TEXT[code] ?? TEXT.LIMIT_USER
  const [left, setLeft] = useState(untilKstMidnight)
  useEffect(() => {
    if (!open) return undefined
    setLeft(untilKstMidnight())
    const t = setInterval(() => setLeft(untilKstMidnight()), 30000)
    return () => clearInterval(t)
  }, [open])
  const showUsage = code === 'LIMIT_USER' && usage?.limit > 0
  return (
    <Notice
      open={open}
      icon={<Hourglass />}
      title={text.title}
      lines={text.lines}
      actions={[{ label: '확인', onClick: onClose, primary: true }]}
      onClose={onClose}
    >
      <div className="st-limit-card">
        {showUsage && (
          <div className="st-limit-row">
            <span>오늘 사용</span>
            <b>
              {usage.limit} / {usage.limit}회
            </b>
          </div>
        )}
        {showUsage && (
          <div className="st-limit-bar" aria-hidden>
            <i />
          </div>
        )}
        <div className="st-limit-row">
          <span>다시 채워지기까지</span>
          <b className="is-accent">{left}</b>
        </div>
      </div>
    </Notice>
  )
}
