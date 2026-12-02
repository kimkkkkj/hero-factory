import clear from '../../assets/legacy/clear.png'
import eraser from '../../assets/legacy/eraser.png'
import home from '../../assets/legacy/home.png'
import i from '../../assets/legacy/i.png'
import info from '../../assets/legacy/info.png'
import logout from '../../assets/legacy/logout.png'
import pencil from '../../assets/legacy/pencil.png'
import redo from '../../assets/legacy/redo.png'
import sample from '../../assets/legacy/sample.png'
import sample1 from '../../assets/legacy/sample1.png'
import sample2 from '../../assets/legacy/sample2.png'
import sample3 from '../../assets/legacy/sample3.png'
import sample4 from '../../assets/legacy/sample4.png'
import undo from '../../assets/legacy/undo.png'

/** 원본 시안(demo/icon)의 PNG 아이콘. 모양만 마스크로 쓰고 색은 currentColor라 상태별 색을 CSS로 맞춘다. */
const LEGACY_ICONS = { clear, eraser, home, i, info, logout, pencil, redo, sample, sample1, sample2, sample3, sample4, undo }

export default function LegacyIcon({ name, size = 18, className = '' }) {
  const url = `url(${LEGACY_ICONS[name]})`
  return (
    <span
      className={`legacy-icon ${className}`}
      style={{ width: size, height: size, WebkitMaskImage: url, maskImage: url }}
      aria-hidden
    />
  )
}
