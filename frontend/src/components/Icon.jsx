import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import {
  faArrowRightFromBracket,
  faArrowUpFromBracket,
  faArrowUpRightFromSquare,
  faBars,
  faCheck,
  faChevronDown,
  faChevronLeft,
  faChevronRight,
  faCircleExclamation,
  faCircleInfo,
  faCube,
  faDice,
  faDownload,
  faEraser,
  faExpand,
  faFilm,
  faHouse,
  faLink,
  faLock,
  faLockOpen,
  faMagnifyingGlass,
  faMinus,
  faMoon,
  faPalette,
  faPause,
  faPencil,
  faPlay,
  faPlus,
  faRotateLeft,
  faRotateRight,
  faShareNodes,
  faTableColumns,
  faTableCellsLarge,
  faWandMagicSparkles,
  faXmark,
} from '@fortawesome/free-solid-svg-icons'
import {
  faBell,
  faClock,
  faCopy,
  faFolder,
  faHand,
  faImage,
  faStar,
  faSun,
  faTrashCan,
  faUser,
  faWindowMaximize,
} from '@fortawesome/free-regular-svg-icons'

/** 화면에서 쓰는 이름 → Font Awesome 아이콘. 이름은 그대로 두고 그림만 Font Awesome 으로 바꿨다 */
const ICONS = {
  pencil: faPencil,
  eraser: faEraser,
  undo: faRotateLeft,
  redo: faRotateRight,
  trash: faTrashCan,
  upload: faArrowUpFromBracket,
  download: faDownload,
  info: faCircleInfo,
  bell: faBell,
  close: faXmark,
  hand: faHand,
  fit: faExpand,
  sidebar: faTableColumns,
  clock: faClock,
  left: faChevronLeft,
  right: faChevronRight,
  down: faChevronDown,
  copy: faCopy,
  link: faLink,
  share: faShareNodes,
  sparkle: faWandMagicSparkles,
  dice: faDice,
  lock: faLock,
  unlock: faLockOpen,
  user: faUser,
  search: faMagnifyingGlass,
  menu: faBars,
  home: faHouse,
  logout: faArrowRightFromBracket,
  image: faImage,
  play: faPlay,
  pause: faPause,
  check: faCheck,
  alert: faCircleExclamation,
  star: faStar,
  folder: faFolder,
  palette: faPalette,
  grid: faTableCellsLarge,
  film: faFilm,
  layout: faWindowMaximize,
  cube: faCube,
  plus: faPlus,
  minus: faMinus,
  sun: faSun,
  moon: faMoon,
  external: faArrowUpRightFromSquare,
}

/**
 * 아이콘. 예전 인라인 SVG 와 같은 사용법(name · size · className · title · style)을 그대로 받는다.
 * Font Awesome 은 채워진 모양이라 stroke · fill 은 받기만 하고 쓰지 않는다.
 * size 는 대략의 크기(px). 너비를 고정(fixedWidth)해 버튼 안에서 가운데가 흔들리지 않게 한다.
 */
export default function Icon({ name, size = 20, className, title, style }) {
  const icon = ICONS[name]
  if (!icon) return null
  return (
    <FontAwesomeIcon
      icon={icon}
      fixedWidth
      className={className}
      title={title}
      aria-hidden={title ? undefined : true}
      style={{ fontSize: Math.round(size * 0.86), ...style }}
    />
  )
}
