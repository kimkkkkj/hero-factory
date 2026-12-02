export const fmtDate = (s) => (s ? new Date(s).toLocaleDateString('ko-KR') : '-')
export const fmtDateTime = (s) =>
  s ? new Date(s).toLocaleString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : '-'

export const MODE_LABEL = { OBJECT: 'Object', SPRITE: 'Sprite Sheet', UI: 'UI/UX', ANIMATION: 'Animation' }

/** 공개 공유 페이지의 절대 주소 */
export const shareUrl = (token) => `${window.location.origin}${import.meta.env.BASE_URL}share/${token}`
