import { useCallback, useEffect, useImperativeHandle, useRef } from 'react'

const MAX_HISTORY = 50
/** 내보내는 스케치의 긴 변(px) */
const EXPORT_SIDE = 1024
/** 원본 #drawingCanvas 배경색. 내보낼 때도 이 색 위에 합쳐 화면에 보이는 그대로 보낸다. */
export const CANVAS_BG = '#0F1014'

const NO_VIEW = { z: 1, x: 0, y: 0 }

/** 그린 것 하나를 2D 컨텍스트에 그린다. 좌표 · 굵기는 모두 월드(무한 캔버스) 단위 */
function paint(c, it) {
  if (it.type === 'image') {
    c.globalCompositeOperation = 'source-over'
    c.drawImage(it.img, it.x, it.y, it.w, it.h)
    return
  }
  c.globalCompositeOperation = it.tool === 'eraser' ? 'destination-out' : 'source-over'
  c.strokeStyle = it.color
  c.fillStyle = it.color
  c.lineWidth = it.width
  c.lineCap = 'round'
  c.lineJoin = 'round'
  const p = it.points
  c.beginPath()
  if (p.length === 1) {
    c.arc(p[0][0], p[0][1], it.width / 2, 0, Math.PI * 2)
    c.fill()
    return
  }
  c.moveTo(p[0][0], p[0][1])
  for (let i = 1; i < p.length; i++) c.lineTo(p[i][0], p[i][1])
  c.stroke()
}

/** 지우개를 뺀, 실제로 그린 것들이 차지하는 범위 */
function bounds(items) {
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const it of items) {
    if (it.type === 'image') {
      minX = Math.min(minX, it.x)
      minY = Math.min(minY, it.y)
      maxX = Math.max(maxX, it.x + it.w)
      maxY = Math.max(maxY, it.y + it.h)
    } else if (it.tool !== 'eraser') {
      const r = it.width / 2
      for (const [x, y] of it.points) {
        minX = Math.min(minX, x - r)
        minY = Math.min(minY, y - r)
        maxX = Math.max(maxX, x + r)
        maxY = Math.max(maxY, y + r)
      }
    }
  }
  return minX === Infinity ? null : { minX, minY, maxX, maxY }
}

/**
 * 무한 캔버스(피그마처럼): 그린 선을 월드 좌표로 기억해 두고, 보기(view = 배율 z · 위치 x, y)가 바뀔 때마다 다시 그린다.
 * 그래서 축소해도 종이가 작아지지 않고, 화면 어디든 계속 그릴 수 있다.
 * - 되돌리기 · 다시 실행은 그린 목록 단위
 * - 내보내기는 그린 것들이 있는 범위만 잘라 지금 스케치판 바탕(background) 위에 합친다
 * - 모눈은 CSS 배경 레이어라 전송되는 스케치에는 포함되지 않는다
 */
export default function DrawingCanvas({ ref, tool, size, color, disabled, onHistoryChange, label, view = NO_VIEW, getFocus, background = CANVAS_BG }) {
  const canvasRef = useRef(null)
  const items = useRef([])
  const undoStack = useRef([])
  const redoStack = useRef([])
  const current = useRef(null)
  const viewRef = useRef(view)
  const cursorRef = useRef(null)
  const brush = tool === 'pen' || tool === 'eraser'

  const dpr = () => Math.min(2, window.devicePixelRatio || 1)
  const isEmpty = useCallback(() => !bounds(items.current), [])

  const render = useCallback(() => {
    const cv = canvasRef.current
    if (!cv) return
    const c = cv.getContext('2d')
    const v = viewRef.current
    const d = dpr()
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.clearRect(0, 0, cv.width, cv.height)
    c.setTransform(d * v.z, 0, 0, d * v.z, d * v.x, d * v.y)
    for (const it of items.current) paint(c, it)
    if (current.current) paint(c, current.current)
    c.globalCompositeOperation = 'source-over'
  }, [])

  const notify = useCallback(() => {
    onHistoryChange?.({ canUndo: undoStack.current.length > 0, canRedo: redoStack.current.length > 0, empty: isEmpty() })
  }, [onHistoryChange, isEmpty])

  const commit = useCallback(
    (next) => {
      undoStack.current.push(items.current)
      if (undoStack.current.length > MAX_HISTORY) undoStack.current.shift()
      redoStack.current = []
      items.current = next
      render()
      notify()
    },
    [render, notify],
  )

  // 보기가 바뀌면 다시 그린다
  useEffect(() => {
    viewRef.current = view
    render()
  }, [view, render])

  // 화면 크기에 맞춰 해상도를 맞춘다(그린 내용은 월드 좌표라 그대로)
  useEffect(() => {
    const cv = canvasRef.current
    const fit = () => {
      const w = Math.round(cv.clientWidth * dpr())
      const h = Math.round(cv.clientHeight * dpr())
      if (!w || !h || (w === cv.width && h === cv.height)) return
      cv.width = w
      cv.height = h
      render()
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(cv)
    notify()
    return () => ro.disconnect()
  }, [render, notify])

  /** 화면 좌표 → 월드 좌표 */
  const point = (e) => {
    const r = canvasRef.current.getBoundingClientRect()
    const v = viewRef.current
    return [(e.clientX - r.left - v.x) / v.z, (e.clientY - r.top - v.y) / v.z]
  }

  const onPointerDown = (e) => {
    if (disabled || (e.pointerType === 'mouse' && e.button !== 0)) return
    e.preventDefault()
    try {
      canvasRef.current.setPointerCapture(e.pointerId)
    } catch {
      /* 이미 끝난 포인터면 무시 */
    }
    current.current = { type: 'stroke', tool, color, width: tool === 'eraser' ? size * 2.5 : size, points: [point(e)] }
    render()
  }

  /** 붓 커서: 지금 굵기(화면 배율 반영) · 색의 동그라미를 마우스 자리에 둔다 */
  const moveCursor = (e) => {
    const el = cursorRef.current
    if (!el) return
    if (!brush || disabled || e.pointerType === 'touch') {
      el.classList.remove('is-on')
      return
    }
    const r = canvasRef.current.getBoundingClientRect()
    const d = Math.max(6, (tool === 'eraser' ? size * 2.5 : size) * viewRef.current.z)
    el.style.width = `${d}px`
    el.style.height = `${d}px`
    el.style.transform = `translate(${e.clientX - r.left - d / 2}px, ${e.clientY - r.top - d / 2}px)`
    el.classList.add('is-on')
  }

  const onPointerMove = (e) => {
    moveCursor(e)
    const s = current.current
    if (!s) return
    const list = e.nativeEvent.getCoalescedEvents?.()
    const events = list?.length ? list : [e.nativeEvent]
    const c = canvasRef.current.getContext('2d')
    const v = viewRef.current
    const d = dpr()
    c.setTransform(d * v.z, 0, 0, d * v.z, d * v.x, d * v.y)
    // 새로 늘어난 구간만 덧그린다(전체 다시 그리기는 끝날 때 · 보기가 바뀔 때)
    for (const ev of events) {
      const p = point(ev)
      const prev = s.points[s.points.length - 1]
      s.points.push(p)
      paint(c, { ...s, points: [prev, p] })
    }
    c.globalCompositeOperation = 'source-over'
  }

  const end = () => {
    const s = current.current
    if (!s) return
    current.current = null
    commit([...items.current, s])
  }

  const step = (from, to) => {
    if (!from.current.length) return
    to.current.push(items.current)
    items.current = from.current.pop()
    render()
    notify()
  }

  useImperativeHandle(
    ref,
    () => ({
      undo: () => step(undoStack, redoStack),
      redo: () => step(redoStack, undoStack),
      clear: () => items.current.length && commit([]),
      isEmpty,
      /** 테마를 바꿀 때 기본 잉크(흰색 ↔ 검은색)로 그린 선을 새 잉크로 바꾼다. 되돌리기 기록에는 남기지 않는다 */
      recolor: (from, to) => {
        const swap = (list) => list.map((it) => (it.type === 'stroke' && it.color.toLowerCase() === from ? { ...it, color: to } : it))
        items.current = swap(items.current)
        undoStack.current = undoStack.current.map(swap)
        redoStack.current = redoStack.current.map(swap)
        render()
      },
      /** 그린 것들이 차지하는 월드 범위(화면 맞춤용). 없으면 null */
      getBounds: () => bounds(items.current),
      /** 그린 범위(+여백)만 잘라 화면과 같은 어두운 바탕 위에 합쳐 PNG Blob으로 내보낸다. */
      toBlob: () =>
        new Promise((resolve) => {
          const b = bounds(items.current) || { minX: 0, minY: 0, maxX: 512, maxY: 512 }
          const pad = Math.max(24, 0.08 * Math.max(b.maxX - b.minX, b.maxY - b.minY))
          const x0 = b.minX - pad
          const y0 = b.minY - pad
          const w = b.maxX - b.minX + pad * 2
          const h = b.maxY - b.minY + pad * 2
          const k = Math.min(4, EXPORT_SIDE / Math.max(w, h))
          const W = Math.max(1, Math.round(w * k))
          const H = Math.max(1, Math.round(h * k))
          // 지우개(destination-out)가 바탕까지 지우지 않도록 그림 층을 따로 그린 뒤 바탕 위에 얹는다
          const layer = document.createElement('canvas')
          layer.width = W
          layer.height = H
          const l = layer.getContext('2d')
          l.setTransform(k, 0, 0, k, -x0 * k, -y0 * k)
          for (const it of items.current) paint(l, it)
          const out = document.createElement('canvas')
          out.width = W
          out.height = H
          const o = out.getContext('2d')
          o.fillStyle = background
          o.fillRect(0, 0, W, H)
          o.drawImage(layer, 0, 0)
          out.toBlob((blob) => resolve(blob), 'image/png')
        }),
      /** 업로드한 이미지나 다시 열기한 스케치를 보이는 가운데에 맞춰 놓는다(기존 그림은 바꾼다). */
      loadImage: (src) =>
        new Promise((resolve, reject) => {
          const img = new Image()
          img.onload = () => {
            const cv = canvasRef.current
            const f = getFocus?.() || { cx: cv.clientWidth / 2, cy: cv.clientHeight / 2, w: cv.clientWidth, h: cv.clientHeight }
            const v = viewRef.current
            const s = Math.min((f.w * 0.8) / img.width, (f.h * 0.8) / img.height) / v.z
            const w = img.width * s
            const h = img.height * s
            const cx = (f.cx - v.x) / v.z
            const cy = (f.cy - v.y) / v.z
            commit([{ type: 'image', img, x: cx - w / 2, y: cy - h / 2, w, h }])
            resolve()
          }
          img.onerror = () => reject(new Error('이미지를 읽을 수 없어요.'))
          img.src = src
        }),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [commit, render, notify, isEmpty, getFocus, background],
  )

  return (
    <>
      <canvas
        ref={canvasRef}
        id="drawingCanvas"
        className={`drawing-canvas tool-${tool} ${brush && !disabled ? 'has-brush' : ''}`}
        aria-label={label}
        role="img"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={end}
        onPointerCancel={end}
        onLostPointerCapture={end}
        onPointerLeave={() => cursorRef.current?.classList.remove('is-on')}
      />
      <span ref={cursorRef} className={`brush-cursor ${tool === 'eraser' ? 'is-eraser' : ''}`} style={{ '--brush': color }} aria-hidden />
    </>
  )
}
