export const won = (n) => `₩${(n ?? 0).toLocaleString('ko-KR')}`
export const fmtDate = (s) => (s ? new Date(s).toLocaleDateString('ko-KR') : '-')
export const fmtDateTime = (s) =>
  s ? new Date(s).toLocaleString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : '-'

export const MODE_LABEL = { OBJECT: 'Object', SPRITE: 'Sprite Sheet', UI: 'UI/UX', ANIMATION: 'Animation' }
export const CATEGORY_LABEL = { CHARACTER: '캐릭터', ANIMATION: '애니메이션', UI: 'UI/UX', SPRITE: '스프라이트시트', OBJECT: '사물/오브젝트' }
export const CATEGORIES = Object.entries(CATEGORY_LABEL).map(([key, label]) => ({ key, label }))

/** 공개 공유 페이지의 절대 주소 */
export const shareUrl = (token) => `${window.location.origin}${import.meta.env.BASE_URL}share/${token}`
