/**
 * 생성 화면 전용 선 아이콘(직접 그린 것). 24 × 24 칸, 둥근 끝, 같은 선 굵기로 한 벌처럼 보이게 한다.
 * fill: 'spark' 처럼 채워 그리는 것은 FILLED 에 둔다.
 */
const PATHS = {
  pencil: (
    <>
      <path d="M4.5 19.5 5.4 15.6 15.3 5.7a2 2 0 0 1 2.8 0l.2.2a2 2 0 0 1 0 2.8L8.4 18.6z" />
      <path d="M13.6 7.4 16.6 10.4" />
    </>
  ),
  eraser: (
    <>
      <path d="M9 19.5h11" />
      <path d="M5 14.3 13.6 5.7a2 2 0 0 1 2.8 0l2.9 2.9a2 2 0 0 1 0 2.8L11.2 19.5H8.6L5 15.9a1.1 1.1 0 0 1 0-1.6z" />
      <path d="M9.6 9.7 15.3 15.4" />
    </>
  ),
  hand: (
    <>
      <path d="M8.5 12.5V6.8a1.5 1.5 0 0 1 3 0V11" />
      <path d="M11.5 10.5V5.3a1.5 1.5 0 0 1 3 0v5.2" />
      <path d="M14.5 10.5V7.3a1.5 1.5 0 0 1 3 0v6.4a6.3 6.3 0 0 1-6.3 6.3h-.4a6 6 0 0 1-4.8-2.4l-2.6-3.5a1.5 1.5 0 0 1 2.3-1.9l1.8 1.8" />
    </>
  ),
  undo: (
    <>
      <path d="M8.5 13.5 4.5 9.5l4-4" />
      <path d="M4.5 9.5h9.8a5.2 5.2 0 0 1 0 10.5H11" />
    </>
  ),
  redo: (
    <>
      <path d="M15.5 13.5 19.5 9.5l-4-4" />
      <path d="M19.5 9.5H9.7a5.2 5.2 0 0 0 0 10.5H13" />
    </>
  ),
  trash: (
    <>
      <path d="M4.5 7h15" />
      <path d="M9.5 7V5.3a1.3 1.3 0 0 1 1.3-1.3h2.4a1.3 1.3 0 0 1 1.3 1.3V7" />
      <path d="M6.5 7l.8 11.1a2 2 0 0 0 2 1.9h5.4a2 2 0 0 0 2-1.9L17.5 7" />
      <path d="M10.2 11v5M13.8 11v5" />
    </>
  ),
  upload: (
    <>
      <path d="M12 15V4.5" />
      <path d="M7.8 8.5 12 4.3l4.2 4.2" />
      <path d="M4.5 14.5v2.8a2.7 2.7 0 0 0 2.7 2.7h9.6a2.7 2.7 0 0 0 2.7-2.7v-2.8" />
    </>
  ),
  fit: (
    <>
      <path d="M4.5 9V6.7a2.2 2.2 0 0 1 2.2-2.2H9" />
      <path d="M15 4.5h2.3a2.2 2.2 0 0 1 2.2 2.2V9" />
      <path d="M19.5 15v2.3a2.2 2.2 0 0 1-2.2 2.2H15" />
      <path d="M9 19.5H6.7a2.2 2.2 0 0 1-2.2-2.2V15" />
    </>
  ),
  minus: <path d="M6.5 12h11" />,
  plus: <path d="M12 6.5v11M6.5 12h11" />,
  // 추천: 전구
  bulb: (
    <>
      <path d="M9.5 17.5h5M10.5 20.5h3" />
      <path d="M12 3.5a6 6 0 0 0-3.7 10.7c.7.6 1.2 1.4 1.2 2.3v1h5v-1c0-.9.5-1.7 1.2-2.3A6 6 0 0 0 12 3.5z" />
    </>
  ),
}

/** 채워 그리는 아이콘 */
const FILLED = {
  // 생성하기: 큰 별빛 하나 + 작은 별빛 둘
  spark: (
    <>
      <path d="M10.5 3.5c.6 4 2.2 5.6 6.2 6.2-4 .6-5.6 2.2-6.2 6.2-.6-4-2.2-5.6-6.2-6.2 4-.6 5.6-2.2 6.2-6.2z" />
      <path d="M18 14c.3 1.8 1 2.5 2.8 2.8-1.8.3-2.5 1-2.8 2.8-.3-1.8-1-2.5-2.8-2.8 1.8-.3 2.5-1 2.8-2.8z" />
      <path d="M18.5 3.5c.2 1.1.6 1.5 1.7 1.7-1.1.2-1.5.6-1.7 1.7-.2-1.1-.6-1.5-1.7-1.7 1.1-.2 1.5-.6 1.7-1.7z" />
    </>
  ),
}

export default function LineIcon({ name, size = 18, stroke = 1.8, className }) {
  if (FILLED[name])
    return (
      <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" className={className} aria-hidden>
        {FILLED[name]}
      </svg>
    )
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      {PATHS[name]}
    </svg>
  )
}
