import { useEffect, useRef } from 'react'

/**
 * key 가 바뀔 때마다 ref 가 가리키는 칸을 살짝 떠오르게 다시 보여 준다(처음 그릴 때는 건너뜀).
 * 탭 · 보기 전환을 부드럽게 하려고 쓴다. '동작 줄이기' 설정이면 움직이지 않는다.
 */
export default function useFadeOnChange(ref, key, dy = 6) {
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    ref.current?.animate([{ opacity: 0, transform: `translateY(${dy}px)` }, { opacity: 1, transform: 'none' }], {
      duration: 240,
      easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)',
    })
  }, [ref, key, dy])
}
