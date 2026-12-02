import { Link } from 'react-router-dom'

/** 원본 시안의 .learn-more 버튼(파란 원이 펼쳐지는 화살표 이동 버튼). */
export default function LearnMore({ to, children }) {
  return (
    <Link to={to} className="learn-more">
      <span className="circle" aria-hidden>
        <span className="icon arrow" />
      </span>
      <span className="button-text">{children}</span>
    </Link>
  )
}
