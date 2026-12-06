import { useLayoutEffect, useRef } from 'react'

/**
 * 고른 칸 뒤에 깔리는 바탕 하나. 고른 것이 바뀌면 그 자리로 미끄러져 간다.
 * 부모(.has-pill)의 바로 아래 자식 중 .is-on 을 찾아 위치 · 크기를 맞춘다. watch 가 바뀔 때마다 다시 잰다.
 * 처음 놓일 때는 움직이지 않고 그 자리에 바로 나타난다.
 */
export default function SlidePill({ watch }) {
  const ref = useRef(null)
  const placed = useRef(false)

  const place = () => {
    const pill = ref.current
    const wrap = pill?.parentElement
    if (!wrap) return
    const on = wrap.querySelector(':scope > .is-on')
    if (!on) {
      pill.style.opacity = '0'
      placed.current = false
      return
    }
    if (!placed.current) pill.style.transition = 'none'
    // transform 으로 옮기면 브라우저가 따로 층을 만들면서 옆 글자를 잠깐 다르게(파랗게) 그린다 → left · top 으로 옮긴다
    pill.style.left = `${on.offsetLeft}px`
    pill.style.top = `${on.offsetTop}px`
    pill.style.width = `${on.offsetWidth}px`
    pill.style.height = `${on.offsetHeight}px`
    pill.style.opacity = '1'
    if (!placed.current) {
      pill.getBoundingClientRect() // 바로 놓인 자리를 확정한 뒤 다시 움직임을 켠다
      pill.style.transition = ''
      placed.current = true
    }
  }

  useLayoutEffect(place, [watch])

  // 패널 너비가 바뀌거나(접기 · 창 크기) 줄이 늘고 줄면 다시 맞춘다
  useLayoutEffect(() => {
    const wrap = ref.current?.parentElement
    if (!wrap || typeof ResizeObserver === 'undefined') return undefined
    const ro = new ResizeObserver(() => place())
    ro.observe(wrap)
    return () => ro.disconnect()
  }, [])

  return <span ref={ref} className="slide-pill" aria-hidden />
}
