import { useEffect, useState } from 'react'
import { AuthImage } from '../../components/common'
import useAuthImage from '../../hooks/useAuthImage'

const WAITING = { QUEUED: '대기 중', PENDING: '대기 중', RUNNING: '만드는 중' }
const FPS = 8

/**
 * 시트(스프라이트 · 애니메이션) 썸네일: 시트 전체 대신 첫 칸 하나를 크게 보여 주고,
 * 카드에 마우스를 올리면 칸을 넘기며 재생한다(애니메이션은 전체 프레임, 스프라이트는 첫 줄).
 */
function SheetThumb({ id, cols, rows, frames, playing }) {
  const { url } = useAuthImage(id, 'thumb')
  const [aspect, setAspect] = useState(1)
  const [frame, setFrame] = useState(0)
  useEffect(() => {
    if (!playing) return undefined
    const t = setInterval(() => setFrame((f) => (f + 1) % frames), 1000 / FPS)
    return () => {
      clearInterval(t)
      setFrame(0)
    }
  }, [playing, frames])
  if (!url) return <span className="wk-sheet-wait skeleton" />
  const c = frame % cols
  const r = Math.floor(frame / cols)
  return (
    <span className="wk-sheet" style={{ aspectRatio: aspect }}>
      <img
        src={url}
        alt=""
        onLoad={(e) => setAspect(e.currentTarget.naturalWidth / cols / (e.currentTarget.naturalHeight / rows))}
        style={{ width: `${cols * 100}%`, height: `${rows * 100}%`, transform: `translate(${(-c * 100) / cols}%, ${(-r * 100) / rows}%)` }}
      />
    </span>
  )
}

export default function WorkThumb({ g, playing }) {
  if (g.status === 'FAILED') return <span className="wk-state is-fail">만들지 못했어요</span>
  if (g.status !== 'SUCCEEDED')
    return (
      <span className="wk-state">
        <span className="op-spin" aria-hidden />
        {WAITING[g.status] ?? '만드는 중'}
      </span>
    )
  const o = g.options || {}
  if (g.mode === 'ANIMATION' || g.mode === 'SPRITE') {
    const cols = o.cols || 4
    const rows = o.rows || (g.mode === 'ANIMATION' ? 2 : 1)
    const frames = g.mode === 'ANIMATION' ? Math.min(o.frames || cols * rows, cols * rows) : cols
    return <SheetThumb id={g.id} cols={cols} rows={rows} frames={frames} playing={playing} />
  }
  return <AuthImage id={g.id} variant="thumb" alt="" />
}
