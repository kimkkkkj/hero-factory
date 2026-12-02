import { useCallback, useEffect, useImperativeHandle, useRef } from 'react'

export const CANVAS_SIZE = 768
const MAX_HISTORY = 30

/**
 * 원본 service.js의 캔버스(그리기·되돌리기·다시실행·모두 지우기)를 React로 옮겼다.
 * - 마우스·터치·펜 모두 Pointer Events로 처리
 * - 모눈은 CSS 배경 레이어라 전송되는 스케치에는 포함되지 않는다(원본은 캔버스에 직접 그려 지우개에 지워졌음)
 * - 지우개는 배경색 칠하기 대신 destination-out(투명)으로 지운다
 */
export default function DrawingCanvas({ ref, tool, size, color, disabled, onHistoryChange, label }) {
  const canvasRef = useRef(null)
  const undoStack = useRef([])
  const redoStack = useRef([])
  const drawing = useRef(false)
  const last = useRef(null)

  const ctx = () => canvasRef.current.getContext('2d', { willReadFrequently: true })

  const notify = useCallback(() => {
    onHistoryChange?.({ canUndo: undoStack.current.length > 0, canRedo: redoStack.current.length > 0 })
  }, [onHistoryChange])

  const snapshot = useCallback(() => {
    const c = canvasRef.current
    undoStack.current.push(ctx().getImageData(0, 0, c.width, c.height))
    if (undoStack.current.length > MAX_HISTORY) undoStack.current.shift()
    redoStack.current = []
  }, [])

  const point = (e) => {
    const rect = canvasRef.current.getBoundingClientRect()
    return {
      x: ((e.clientX - rect.left) * CANVAS_SIZE) / rect.width,
      y: ((e.clientY - rect.top) * CANVAS_SIZE) / rect.height,
    }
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
    const c = canvasRef.current
    to.current.push(ctx().getImageData(0, 0, c.width, c.height))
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
        ctx().clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE)
        notify()
      },
      isEmpty: () => {
        const data = ctx().getImageData(0, 0, CANVAS_SIZE, CANVAS_SIZE).data
        for (let i = 3; i < data.length; i += 4) if (data[i] > 8) return false
        return true
      },
      /** 흰 배경 위에 합쳐 PNG Blob으로 내보낸다(AI가 선을 잘 읽도록). */
      toBlob: () =>
        new Promise((resolve) => {
          const out = document.createElement('canvas')
          out.width = CANVAS_SIZE
          out.height = CANVAS_SIZE
          const o = out.getContext('2d')
          o.fillStyle = '#ffffff'
          o.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE)
          o.drawImage(canvasRef.current, 0, 0)
          out.toBlob((b) => resolve(b), 'image/png')
        }),
      /** 업로드한 이미지나 다시 열기한 스케치를 캔버스에 맞춰 그린다. */
      loadImage: (src) =>
        new Promise((resolve, reject) => {
          const img = new Image()
          img.onload = () => {
            snapshot()
            const c = ctx()
            c.globalCompositeOperation = 'source-over'
            c.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE)
            const scale = Math.min(CANVAS_SIZE / img.width, CANVAS_SIZE / img.height)
            const w = img.width * scale
            const h = img.height * scale
            c.drawImage(img, (CANVAS_SIZE - w) / 2, (CANVAS_SIZE - h) / 2, w, h)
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

  useEffect(() => {
    const c = canvasRef.current
    c.width = CANVAS_SIZE
    c.height = CANVAS_SIZE
  }, [])

  return (
    <canvas
      ref={canvasRef}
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
