import { useCallback, useEffect, useRef, useState } from 'react'
import { ZOOM_MAX, ZOOM_MIN } from './ToolBar'

const clamp = (z) => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z))
const isTyping = (el) => el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)

/**
 * 스케치판 보기(배율 · 위치)를 포토샵처럼 다룬다.
 * - Ctrl(⌘) + 휠: 마우스가 있는 곳을 기준으로 확대 · 축소 (화면 어디서든, 브라우저 확대 대신)
 * - Ctrl(⌘) + = / − : 가운데를 기준으로 확대 · 축소, Ctrl(⌘) + 0 : 100%로
 * - 휠 · Shift + 휠: 캔버스를 위아래 · 좌우로 옮기기
 * - Space 를 누른 채 끌기, 또는 손 도구(handTool)로 끌기: 화면 옮기기
 * - fitTo(범위): 그린 것 전체가 가운데 칸에 들어오게 맞추기
 * board: 화면 전체에 깔린 보드, center: 보이는 가운데 칸(배율 버튼의 기준점)
 * locked: 결과를 보는 동안에는 확대 · 옮기기를 모두 멈춘다(결과는 가운데에 고정). Ctrl + 휠의 브라우저 확대만 막는다
 */
export default function useBoardView(boardRef, centerRef, handTool = false, locked = false) {
  const [view, setView] = useState({ z: 1, x: 0, y: 0 })
  const lockedRef = useRef(locked)
  lockedRef.current = locked
  const [spaceHeld, setSpaceHeld] = useState(false)
  const [dragging, setDragging] = useState(false)
  const viewRef = useRef(view)
  viewRef.current = view

  /** 보드 기준 좌표 (px, py) 가 제자리에 머물도록 배율을 바꾼다. next 는 새 배율 또는 (지금 배율) => 새 배율 */
  const zoomAt = useCallback((next, px, py) => {
    setView((v) => {
      const nextZ = typeof next === 'function' ? next(v.z) : next
      const z = clamp(Math.round(nextZ * 100) / 100)
      if (z === v.z) return v
      const k = z / v.z
      return { z, x: px - (px - v.x) * k, y: py - (py - v.y) * k }
    })
  }, [])

  /** 보이는 가운데 칸의 한가운데 (보드 기준 좌표) */
  const center = useCallback(() => {
    const b = boardRef.current?.getBoundingClientRect()
    const c = (centerRef.current || boardRef.current)?.getBoundingClientRect()
    if (!b || !c) return [0, 0]
    return [c.left - b.left + c.width / 2, c.top - b.top + c.height / 2]
  }, [boardRef, centerRef])

  const setZoom = useCallback(
    (z) => {
      if (z === 1) return setView({ z: 1, x: 0, y: 0 })
      const [px, py] = center()
      zoomAt(z, px, py)
    },
    [center, zoomAt],
  )

  /** 월드 범위(minX..maxY)가 보이는 가운데 칸에 여유 있게 들어오도록 배율 · 위치를 맞춘다. 범위가 없으면 100% */
  const fitTo = useCallback(
    (b) => {
      if (!b) return setView({ z: 1, x: 0, y: 0 })
      const board = boardRef.current?.getBoundingClientRect()
      const c = (centerRef.current || boardRef.current)?.getBoundingClientRect()
      if (!board || !c) return undefined
      // 가운데 칸에서 위(보기 전환) · 아래(입력창) 자리는 빼고 맞춘다
      const top = c.top - board.top + 70
      const bottom = c.bottom - board.top - 130
      const left = c.left - board.left + 40
      const right = c.right - board.left - 40
      const w = Math.max(1, b.maxX - b.minX)
      const h = Math.max(1, b.maxY - b.minY)
      const z = clamp(Math.round(Math.min(1, (right - left) / w, Math.max(60, bottom - top) / h) * 100) / 100)
      const cx = (left + right) / 2
      const cy = (top + bottom) / 2
      return setView({ z, x: cx - ((b.minX + b.maxX) / 2) * z, y: cy - ((b.minY + b.maxY) / 2) * z })
    },
    [boardRef, centerRef],
  )

  // 휠: Ctrl 이면 확대 · 축소(화면 어디서든 브라우저 확대를 막는다), 아니면 보드 위에서만 옮기기
  useEffect(() => {
    const onWheel = (e) => {
      const board = boardRef.current
      if (!board) return
      const studio = board.closest('.studio')
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault()
        if (lockedRef.current) return
        const b = board.getBoundingClientRect()
        // 트랙패드 핀치는 deltaY 가 작게 여러 번 온다: 크기에 비례해 부드럽게
        const factor = Math.exp(-Math.max(-50, Math.min(50, e.deltaY)) * 0.004)
        if (studio?.contains(e.target)) zoomAt((z) => z * factor, e.clientX - b.left, e.clientY - b.top)
        return
      }
      if (lockedRef.current) return
      const v = viewRef.current
      const onBoard = board.contains(e.target)
      // 넓은 화면에서는 휠로 언제든 캔버스를 옮긴다(피그마처럼). 카드가 쌓이는 좁은 화면에서는 기본 보기일 때 페이지 스크롤에 양보
      const stacked = window.matchMedia('(max-width: 1080px)').matches
      if (!onBoard || (stacked && v.z === 1 && v.x === 0 && v.y === 0)) return
      e.preventDefault()
      const dx = e.shiftKey ? e.deltaY : e.deltaX
      const dy = e.shiftKey ? 0 : e.deltaY
      setView((p) => ({ ...p, x: p.x - dx, y: p.y - dy }))
    }
    window.addEventListener('wheel', onWheel, { passive: false })
    return () => window.removeEventListener('wheel', onWheel)
  }, [boardRef, zoomAt])

  // 키보드: Ctrl + = / − / 0, Space(누르고 있는 동안 손 도구)
  useEffect(() => {
    const onDown = (e) => {
      if (e.ctrlKey || e.metaKey) {
        const zoomKey = ['=', '+', '-', '_', '0'].includes(e.key)
        if (zoomKey) e.preventDefault()
        if (!zoomKey || lockedRef.current) return
        if (e.key === '=' || e.key === '+') {
          setZoom((z) => z * 1.25)
        } else if (e.key === '-' || e.key === '_') {
          setZoom((z) => z / 1.25)
        } else {
          setZoom(1)
        }
        return
      }
      if (e.code === 'Space' && !lockedRef.current && !isTyping(document.activeElement) && !(document.activeElement instanceof HTMLButtonElement)) {
        e.preventDefault()
        setSpaceHeld(true)
      }
    }
    const onUp = (e) => e.code === 'Space' && setSpaceHeld(false)
    const onBlur = () => setSpaceHeld(false)
    window.addEventListener('keydown', onDown)
    window.addEventListener('keyup', onUp)
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('keydown', onDown)
      window.removeEventListener('keyup', onUp)
      window.removeEventListener('blur', onBlur)
    }
  }, [setZoom])

  // Space + 끌기 / 손 도구: 캡처 단계에서 가로채 그리기(캔버스의 pointerdown)로 넘어가지 않게 한다
  const hand = !locked && (spaceHeld || handTool)
  useEffect(() => {
    const board = boardRef.current
    if (!board || !hand) return undefined
    let last = null
    const down = (e) => {
      e.stopPropagation()
      e.preventDefault()
      last = [e.clientX, e.clientY]
      setDragging(true)
      board.setPointerCapture?.(e.pointerId)
    }
    const move = (e) => {
      if (!last) return
      e.stopPropagation()
      const dx = e.clientX - last[0]
      const dy = e.clientY - last[1]
      last = [e.clientX, e.clientY]
      setView((p) => ({ ...p, x: p.x + dx, y: p.y + dy }))
    }
    const up = () => {
      last = null
      setDragging(false)
    }
    board.addEventListener('pointerdown', down, true)
    board.addEventListener('pointermove', move, true)
    board.addEventListener('pointerup', up, true)
    board.addEventListener('pointercancel', up, true)
    return () => {
      board.removeEventListener('pointerdown', down, true)
      board.removeEventListener('pointermove', move, true)
      board.removeEventListener('pointerup', up, true)
      board.removeEventListener('pointercancel', up, true)
      setDragging(false)
    }
  }, [boardRef, hand])

  const changed = view.z !== 1 || view.x !== 0 || view.y !== 0
  return { view, setZoom, fitTo, changed, hand, dragging }
}
