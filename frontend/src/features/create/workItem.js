/** 만든 결과 한 건을 글로 보여 줄 때 쓰는 것들(왼쪽 최근 목록 · 작업함이 같이 쓴다) */

/** "방금 전 · 5분 전 · 3시간 전 · 2일 전 · 12월 1일". short 면 '전'을 뺀다(목록 오른쪽 칸용) */
export function ago(iso, short = false) {
  const s = agoText(iso)
  return short ? s.replace(/ 전$/, '') : s
}

function agoText(iso) {
  const t = new Date(iso).getTime()
  if (Number.isNaN(t)) return ''
  const m = Math.floor((Date.now() - t) / 60000)
  if (m < 1) return '방금 전'
  if (m < 60) return `${m}분 전`
  if (m < 60 * 24) return `${Math.floor(m / 60)}시간 전`
  if (m < 60 * 24 * 7) return `${Math.floor(m / 1440)}일 전`
  return new Date(t).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })
}

export const STATUS_TEXT = { PENDING: '대기 중', RUNNING: '만드는 중', FAILED: '실패' }

export const MODE_NOUN = { OBJECT: '캐릭터', SPRITE: '스프라이트 시트', UI: 'UI', ANIMATION: '애니메이션' }

/**
 * 설명 없이 스케치로만 만든 결과의 이름: '캐릭터 스케치 · 오후 3:12'(오늘이 아니면 '12/5 오후 3:12').
 * withTime 이 false 면 '캐릭터 스케치'만(시간을 따로 보여 주는 작업함 카드용)
 */
export function sketchTitle(g, withTime = true) {
  if (!withTime) return `${MODE_NOUN[g.mode] ?? ''} 스케치`
  const d = new Date(g.createdAt)
  const time = d.toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' })
  const today = new Date().toDateString() === d.toDateString()
  return `${MODE_NOUN[g.mode] ?? ''} 스케치 · ${today ? time : `${d.getMonth() + 1}/${d.getDate()} ${time}`}`
}

/** 작업함의 날짜 묶음 이름: 오늘 · 어제 · 지난 7일 · 11월(올해) · 2025년 11월 */
export function dayGroup(iso) {
  const d = new Date(iso)
  const start = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime()
  const days = Math.round((start(new Date()) - start(d)) / 86400000)
  if (days <= 0) return '오늘'
  if (days === 1) return '어제'
  if (days < 7) return '지난 7일'
  return d.getFullYear() === new Date().getFullYear() ? `${d.getMonth() + 1}월` : `${d.getFullYear()}년 ${d.getMonth() + 1}월`
}
