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
  // 화면 옮기기(이전 이름 hand 그대로): 가운데 십자 + 위 · 아래 · 좌 · 우 화살촉
  hand: (
    <>
      <path d="M12 3.5v17M3.5 12h17" />
      <path d="M9.4 6.1 12 3.5l2.6 2.6M9.4 17.9 12 20.5l2.6-2.6M6.1 9.4 3.5 12l2.6 2.6M17.9 9.4l2.6 2.6-2.6 2.6" />
    </>
  ),
  // 되돌리기 · 다시 실행: 동그랗게 돌아가는 화살표(끝에 꺾인 화살촉)
  undo: (
    <>
      <path d="M4.8 12.5a7.3 7.3 0 1 0 2.1-5.6L4.5 9.3" />
      <path d="M4.5 4.8v4.5H9" />
    </>
  ),
  redo: (
    <>
      <path d="M19.2 12.5a7.3 7.3 0 1 1-2.1-5.6l2.4 2.4" />
      <path d="M19.5 4.8v4.5H15" />
    </>
  ),
  // 휴지통: 위에 떠 있는 손잡이 막대 + 뚜껑 + 곧은 몸통(안쪽 줄 없이 깔끔하게)
  trash: (
    <>
      <path d="M10 3.8h4" />
      <path d="M4.5 7h15" />
      <path d="M6.8 7v11a2.5 2.5 0 0 0 2.5 2.5h5.4a2.5 2.5 0 0 0 2.5-2.5V7" />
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
  // 시드 자물쇠: 선 몸통 + 고리 + 가운데 열쇠 구멍. 잠금은 고리가 닫히고, 풀림은 고리 오른쪽이 들려 있다
  lock: (
    <>
      <path d="M8 11V8.3a4 4 0 0 1 8 0V11" />
      <rect x="5.2" y="11" width="13.6" height="9.2" rx="2.4" />
      <path d="M12 14.6v2" />
    </>
  ),
  unlock: (
    <>
      <path d="M8 11V8.3a4 4 0 0 1 7.7-1.6" />
      <rect x="5.2" y="11" width="13.6" height="9.2" rx="2.4" />
      <path d="M12 14.6v2" />
    </>
  ),
  // 작업함: 탭이 달린 폴더
  folder: <path d="M3.8 7.2a2 2 0 0 1 2-2h3.6a2 2 0 0 1 1.4.6l1.3 1.3h6.1a2 2 0 0 1 2 2v8.1a2 2 0 0 1-2 2H5.8a2 2 0 0 1-2-2z" />,
  minus: <path d="M6.5 12h11" />,
  plus: <path d="M12 6.5v11M6.5 12h11" />,
  // 추천: 상하좌우가 똑같은 별빛 하나(가운데가 칸 한가운데라 글자와 높이가 딱 맞는다)
  idea: <path d="M12 3.5c.7 4.6 3.9 7.8 8.5 8.5-4.6.7-7.8 3.9-8.5 8.5-.7-4.6-3.9-7.8-8.5-8.5 4.6-.7 7.8-3.9 8.5-8.5z" />,
}

/** 채워 그리는 아이콘 */
const FILLED = {
  // 생성하기: 칸 가운데 큰 별빛(추천 아이콘과 같은 모양) + 오른쪽 위 작은 별빛 하나
  spark: (
    <>
      <path d="M11 5c.75 4.6 3.4 7.25 8 8-4.6.75-7.25 3.4-8 8-.75-4.6-3.4-7.25-8-8 4.6-.75 7.25-3.4 8-8z" transform="translate(0 -1)" />
      <path d="M19 2.5c.35 1.9 1.1 2.65 3 3-1.9.35-2.65 1.1-3 3-.35-1.9-1.1-2.65-3-3 1.9-.35 2.65-1.1 3-3z" />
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
