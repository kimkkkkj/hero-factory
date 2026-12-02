import { useCallback, useEffect, useImperativeHandle, useRef } from 'react'

const MAX_HISTORY = 30
const MAX_SIDE = 1024
/** 원본 #drawingCanvas 배경색. 내보낼 때도 이 색 위에 합쳐 화면에 보이는 그대로 보낸다. */
export const CANVAS_BG = '#0F1014'

/**
 * 원본 service.js의 캔버스(그리기·되돌리기·다시실행·모두 지우기)를 React로 옮겼다.
 * - 원본처럼 영역 크기(가로 100%, 세로 60%)를 그대로 쓰므로 캔버스 해상도를 표시 크기에 맞춘다
 * - 마우스·터치·펜 모두 Pointer Events로 처리
 * - 모눈은 CSS 배경 레이어라 전송되는 스케치에는 포함되지 않는다
 */
export default function DrawingCanvas({ ref, tool, size, color, disabled, onHistoryChange, label }) {
  const canvasRef = useRef(null)
  const undoStack = useRef([])
  const redoStack = useRef([])
  const drawing = useRef(false)
  const last = useRef(null)

  const ctx = () => canvasRef.current.getContext('2d', { willReadFrequently: true })
  const dims = () => ({ w: canvasRef.current.width, h: canvasRef.current.height })

  const notify = useCallback(() => {
    onHistoryChange?.({ canUndo: undoStack.current.length > 0, canRedo: redoStack.current.length > 0 })
  }, [onHistoryChange])

  const snapshot = useCallback(() => {
    const { w, h } = dims()
    undoStack.current.push(ctx().getImageData(0, 0, w, h))
    if (undoStack.current.length > MAX_HISTORY) undoStack.current.shift()
    redoStack.current = []
  }, [])

  const point = (e) => {
    const rect = canvasRef.current.getBoundingClientRect()
    const { w, h } = dims()
    return { x: ((e.clientX - rect.left) * w) / rect.width, y: ((e.clientY - rect.top) * h) / rect.height }
  }

  const stroke = (from, to) => {
    const c = ctx()
    c.globalCompositeOperation = tool === 'eraser' ? 'destination-out' : 'source-over'
    c.strokeStyle = color
    c.lineWidth = tool === 'eraser' ? size * 2.5 : size
    c.lineCap = 'round'
    c.lineJoin = 'round'
    c.beginPath()
    c.moveTo(from.x, from.y)
    c.lineTo(to.x, to.y)
    c.stroke()
  }

  const onPointerDown = (e) => {
    if (disabled || (e.pointerType === 'mouse' && e.button !== 0)) return
    e.preventDefault()
    canvasRef.current.setPointerCapture(e.pointerId)
    snapshot()
    drawing.current = true
    const p = point(e)
    last.current = p
    stroke(p, { x: p.x + 0.01, y: p.y + 0.01 })
  }

  const onPointerMove = (e) => {
    if (!drawing.current) return
    const events = e.nativeEvent.getCoalescedEvents?.() || [e.nativeEvent]
    for (const ev of events) {
      const p = point(ev)
      stroke(last.current, p)
      last.current = p
    }
  }

  const end = () => {
    if (!drawing.current) return
    drawing.current = false
    notify()
  }

  const restore = (from, to) => {
    if (!from.current.length) return
    const { w, h } = dims()
    to.current.push(ctx().getImageData(0, 0, w, h))
    ctx().putImageData(from.current.pop(), 0, 0)
    notify()
  }

  useImperativeHandle(
    ref,
    () => ({
      undo: () => restore(undoStack, redoStack),
      redo: () => restore(redoStack, undoStack),
      clear: () => {
        snapshot()
        const { w, h } = dims()
        ctx().clearRect(0, 0, w, h)
        notify()
      },
      isEmpty: () => {
        const { w, h } = dims()
        const data = ctx().getImageData(0, 0, w, h).data
        for (let i = 3; i < data.length; i += 4) if (data[i] > 8) return false
        return true
      },
      /** 화면과 같은 어두운 바탕 위에 합쳐 PNG Blob으로 내보낸다. */
      toBlob: () =>
        new Promise((resolve) => {
          const { w, h } = dims()
          const out = document.createElement('canvas')
          out.width = w
          out.height = h
          const o = out.getContext('2d')
          o.fillStyle = CANVAS_BG
          o.fillRect(0, 0, w, h)
          o.drawImage(canvasRef.current, 0, 0)
          out.toBlob((b) => resolve(b), 'image/png')
        }),
      /** 업로드한 이미지나 다시 열기한 스케치를 캔버스에 맞춰 그린다. */
      loadImage: (src) =>
        new Promise((resolve, reject) => {
          const img = new Image()
          img.onload = () => {
            snapshot()
            const { w, h } = dims()
            const c = ctx()
            c.globalCompositeOperation = 'source-over'
            c.clearRect(0, 0, w, h)
            const scale = Math.min(w / img.width, h / img.height)
            const dw = img.width * scale
            const dh = img.height * scale
            c.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh)
            notify()
            resolve()
          }
          img.onerror = () => reject(new Error('이미지를 읽을 수 없어요.'))
          img.src = src
        }),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [notify, snapshot],
  )

  // 표시 크기가 바뀌면 해상도를 맞추고, 그려 둔 내용은 비율을 유지해 옮긴다.
  useEffect(() => {
    const c = canvasRef.current
    const fit = () => {
      const rect = c.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const scale = Math.min(1, MAX_SIDE / Math.max(rect.width, rect.height))
      const w = Math.round(rect.width * scale)
      const h = Math.round(rect.height * scale)
      if (w === c.width && h === c.height) return
      let prev = null
      if (c.width && c.height) {
        prev = document.createElement('canvas')
        prev.width = c.width
        prev.height = c.height
        prev.getContext('2d').drawImage(c, 0, 0)
      }
      c.width = w
      c.height = h
      if (prev) {
        const s = Math.min(w / prev.width, h / prev.height)
        ctx().drawImage(prev, (w - prev.width * s) / 2, (h - prev.height * s) / 2, prev.width * s, prev.height * s)
      }
      // 크기가 다른 스냅샷은 되돌릴 수 없으므로 기록을 비운다
      undoStack.current = []
      redoStack.current = []
      notify()
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(c)
    return () => ro.disconnect()
  }, [notify])

  return (
    <canvas
      ref={canvasRef}
      id="drawingCanvas"
      className={`drawing-canvas tool-${tool}`}
      aria-label={label}
      role="img"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={end}
    />
  )
}
