import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { authApi, generationApi } from '../../api'
import { AuthImage } from '../../components/common'
import Icon from '../../components/Icon'
import Modal, { AlertModal } from '../../components/Modal'
import { useAuth } from '../../store/auth'
import { toast } from '../../store/ui'
import StudioSide from '../../features/create/StudioSide'
import Inspector from '../../features/create/Inspector'
import PromptPanel from '../../features/create/PromptPanel'
import DrawingCanvas from '../../features/create/canvas/DrawingCanvas'
import ToolBar, { ZoomControl } from '../../features/create/canvas/ToolBar'
import LineIcon from '../../features/create/LineIcon'
import useBoardView from '../../features/create/canvas/useBoardView'
import Guide from '../../features/create/guide/Guide'
import ResultActions from '../../features/create/output/ResultActions'
import OutputPanel from '../../features/create/output/OutputPanel'
import { CANVAS_BG } from '../../features/create/canvas/DrawingCanvas'
import { ACTIONS, GUIDE_LOCAL_KEY, LAST_OBJECT_KEY, MODES } from '../../features/create/constants'
import '../../features/create/create.css'
import '../../features/create/studio.css'

const POLL_MS = 1000
const POLL_MAX = 240

/** 테마별 기본 잉크(펜 첫 색)와 스케치판 바탕. 바탕은 studio.css 의 --s-canvas 와 같아야 한다 */
const INK = { dark: '#ffffff', light: '#141417' }
const CANVAS = { dark: CANVAS_BG, light: '#F7F7F5' }

export default function CreatePage() {
  const user = useAuth((s) => s.user)
  const ready = useAuth((s) => s.ready)
  const refresh = useAuth((s) => s.refresh)
  const patchUser = useAuth((s) => s.patchUser)
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()

  const initialMode = MODES.some((m) => m.key === params.get('mode')) ? params.get('mode') : 'OBJECT'
  const [mode, setMode] = useState(initialMode)
  const [prompt, setPrompt] = useState('')
  const [style, setStyle] = useState('')
  const [level, setLevel] = useState(50)
  const [seed, setSeed] = useState('')
  const [seedLocked, setSeedLocked] = useState(false)
  const [spriteGrid, setSpriteGrid] = useState({ cols: 4, rows: 4 })
  const [anim, setAnim] = useState({ action: 'walk', frames: 8 })

  const [tool, setTool] = useState('pen')
  const [penSize, setPenSize] = useState(6)
  // 라이트 · 다크: 왼쪽 패널 단추로 바꾸고 다음에도 그대로. 기본 잉크(펜 첫 색)와 스케치판 바탕도 따라 바뀐다
  const [theme, setTheme] = useState(() => (localStorage.getItem('hf-theme') === 'light' ? 'light' : 'dark'))
  const [color, setColor] = useState(() => INK[localStorage.getItem('hf-theme') === 'light' ? 'light' : 'dark'])
  const [hist, setHist] = useState({ canUndo: false, canRedo: false, empty: true })
  // 왼쪽 패널 접기: 다음에 열어도 그대로
  const [leftCollapsed, setLeftCollapsed] = useState(() => localStorage.getItem('hf-left-collapsed') === '1')
  const toggleLeft = () =>
    setLeftCollapsed((v) => {
      localStorage.setItem('hf-left-collapsed', v ? '0' : '1')
      return !v
    })
  const canvasRef = useRef(null)

  const [phase, setPhase] = useState('idle')
  const [error, setError] = useState('')
  const [generation, setGeneration] = useState(null)
  const [baseId, setBaseId] = useState(() => Number(localStorage.getItem(LAST_OBJECT_KEY)) || null)
  const [useBase, setUseBase] = useState(true)

  const [alert, setAlert] = useState(null)
  const [limit, setLimit] = useState(null)
  const [needLogin, setNeedLogin] = useState(false)
  const [guideOpen, setGuideOpen] = useState(false)
  const pollToken = useRef(0)

  // ---------- 가이드: 처음 들어오면 자동으로, 끝까지 보면 다시 안 뜸 ----------
  useEffect(() => {
    if (!ready) return
    const done = user ? user.guideDone : localStorage.getItem(GUIDE_LOCAL_KEY) === '1'
    if (!done) setGuideOpen(true)
    // 로그인 상태가 정해졌을 때 한 번만 판단한다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, user?.id])

  const closeGuide = useCallback(() => {
    setGuideOpen(false)
    localStorage.setItem(GUIDE_LOCAL_KEY, '1')
    const u = useAuth.getState().user
    if (u && !u.guideDone) {
      authApi.guideDone(true).catch(() => {})
      patchUser({ guideDone: true })
    }
  }, [patchUser])

  // ---------- 폴링 ----------
  const poll = useCallback(
    async (id) => {
      const token = ++pollToken.current
      for (let i = 0; i < POLL_MAX; i++) {
        await new Promise((r) => setTimeout(r, i === 0 ? 400 : POLL_MS))
        if (token !== pollToken.current) return
        let g
        try {
          g = await generationApi.get(id)
        } catch (e) {
          if (i > 5) {
            setPhase('error')
            setError(e.message)
            return
          }
          continue
        }
        if (token !== pollToken.current) return
        if (g.status === 'SUCCEEDED') {
          setGeneration(g)
          setPhase('done')
          setSeed(g.seed ?? '')
          if (g.mode === 'OBJECT') {
            setBaseId(g.id)
            localStorage.setItem(LAST_OBJECT_KEY, String(g.id))
          }
          refresh()
          window.dispatchEvent(new Event('hf:notify'))
          return
        }
        if (g.status === 'FAILED') {
          setGeneration(g)
          setPhase('error')
          setError(g.error)
          refresh()
          window.dispatchEvent(new Event('hf:notify'))
          return
        }
      }
      setPhase('error')
      setError('생성이 너무 오래 걸리고 있어요. 잠시 후 내 작업함에서 확인해 주세요.')
    },
    [refresh],
  )

  useEffect(() => () => void pollToken.current++, [])

  // ---------- 다시 열기 (?open=id) ----------
  const openId = params.get('open')
  useEffect(() => {
    if (!openId || !user) return
    let alive = true
    generationApi
      .get(openId)
      .then(async (g) => {
        if (!alive) return
        setMode(g.mode)
        setPrompt(g.prompt || '')
        setStyle(g.style || '')
        setLevel(g.styleLevel ?? 50)
        setSeed(g.seed ?? '')
        setSeedLocked(true)
        if (g.mode === 'SPRITE' && g.options?.cols) setSpriteGrid({ cols: g.options.cols, rows: g.options.rows })
        if (g.mode === 'ANIMATION' && g.options?.action) setAnim({ action: g.options.action, frames: g.options.frames || 8 })
        setGeneration(g)
        if (g.status === 'SUCCEEDED') setPhase('done')
        else if (g.status === 'FAILED') {
          setPhase('error')
          setError(g.error)
        } else {
          setPhase('loading')
          poll(g.id)
        }
        if (g.hasSketch) {
          try {
            const res = await generationApi.image(g.id, 'sketch')
            const url = URL.createObjectURL(res.data)
            await canvasRef.current?.loadImage(url, { knockout: true, ink: INK[localStorage.getItem('hf-theme') === 'light' ? 'light' : 'dark'] })
            URL.revokeObjectURL(url)
          } catch {
            /* 스케치 복원 실패는 무시 */
          }
        }
      })
      .catch((e) => {
        if (!alive) return
        // 지운 작업 주소로 새로고침했을 때: 알림 없이 주소만 비우고 빈 작업대로 시작한다
        if (e.status === 404 || e.code === 'NOT_FOUND') {
          setParams({}, { replace: true })
          return
        }
        toast(e.message, 'error')
      })
    return () => {
      alive = false
    }
  }, [openId, user, poll, setParams])

  // ---------- 캔버스 단축키 ----------
  // B 연필 · E 지우개 · H 손 · Shift+1 화면 맞춤 (포토샵 · 피그마와 같은 글자)
  const toolKeys = useRef(null)
  useEffect(() => {
    const onKey = (e) => {
      const tag = document.activeElement?.tagName
      if (tag === 'TEXTAREA' || tag === 'INPUT' || document.activeElement?.isContentEditable) return
      if (!(e.ctrlKey || e.metaKey || e.altKey)) {
        const k = e.key.toLowerCase()
        const t = { b: 'pen', e: 'eraser', h: 'hand' }[k]
        if (t && !e.shiftKey) toolKeys.current.setTool(t)
        // 1~4: 모드 바꾸기(왼쪽 목록 순서)
        const n = Number(e.key)
        if (!e.shiftKey && n >= 1 && n <= MODES.length) toolKeys.current.mode(MODES[n - 1].key)
        if (e.shiftKey && e.code === 'Digit1') {
          e.preventDefault()
          toolKeys.current.fit()
        }
        // ? : 사용 둘러보기(오른쪽 위 i 단추 대신 단축키로)
        if (e.key === '?') {
          e.preventDefault()
          setGuideOpen(true)
        }
        return
      }
      if (!(e.ctrlKey || e.metaKey)) return
      if (e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault()
        canvasRef.current?.undo()
      } else if (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey)) {
        e.preventDefault()
        canvasRef.current?.redo()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  // 모든 모드에서 그릴 수 있다. 애니메이션에서 직전 Object 결과를 기준 캐릭터로 쓸 때만 스케치판을 덮는다
  const usesBase = mode === 'ANIMATION' && useBase && !!baseId
  // 보기: 스케치 / 결과. 새 결과가 생기거나 다른 결과를 열면 결과 보기로, 그리기 도구를 만지면 스케치 보기로
  const [view, setView] = useState('result')
  const [viewFor, setViewFor] = useState(null)
  if ((generation?.id ?? null) !== viewFor) {
    setViewFor(generation?.id ?? null)
    setView('result')
  }
  const hasResult = phase !== 'idle'
  const showResult = hasResult && view === 'result'
  const toSketch =
    (fn) =>
    (...args) => {
      setView('sketch')
      return fn(...args)
    }
  const pickTool = toSketch(setTool)

  // 화면 배율 · 위치: 포토샵처럼 Ctrl + 휠 / Ctrl + = − 0 / Space + 끌기 (useBoardView)
  const boardRef = useRef(null)
  const hudRef = useRef(null)
  // 결과를 보는 동안에는 보기가 잠긴다: 결과는 가운데에 맞춰 고정, 확대 · 옮기기는 스케치에서만
  // 기준 캐릭터를 쓰는 동안에는 스케치판이 덮여 있으니 확대 · 옮기기도 멈춘다
  const board = useBoardView(boardRef, hudRef, tool === 'hand', showResult || usesBase)
  const fitView = useCallback(() => !showResult && board.fitTo(canvasRef.current?.getBounds()), [board, showResult])
  // 손 도구는 결과를 보면서도 쓸 수 있어 보기를 스케치로 돌리지 않는다
  // 손 도구도 다른 도구처럼 고르면 스케치 보기로 돌아간다(결과 보기는 움직이지 않으므로)
  const chooseTool = pickTool
  toolKeys.current = { setTool: chooseTool, fit: fitView, mode: (k) => !busy && changeMode(k) }

  // 처음 확대 · 축소하면 한 번만: 화면 옮기는 법 안내
  const [panTip, setPanTip] = useState(false)
  if (board.changed && !panTip && !localStorage.getItem('hf-pan-tip')) {
    localStorage.setItem('hf-pan-tip', '1')
    setPanTip(true)
  }
  useEffect(() => {
    if (!panTip) return undefined
    const t = setTimeout(() => setPanTip(false), 9000)
    return () => clearTimeout(t)
  }, [panTip])
  const { z: vz, x: vx, y: vy } = board.view
  // 모눈도 보기를 따라 움직인다(무한 캔버스). 축소해서 촘촘해지면 칸을 두 배씩 넓혀 늘 14~44px 사이로
  let gridStep = 22 * vz
  while (gridStep < 14) gridStep *= 2
  while (gridStep > 44) gridStep /= 2
  const gridStyle = board.changed ? { backgroundSize: `${gridStep}px ${gridStep}px`, backgroundPosition: `${vx + gridStep / 2}px ${vy + gridStep / 2}px` } : undefined
  /** 업로드한 이미지를 놓을 자리: 보이는 가운데 칸(입력창 위쪽) */
  const getFocus = useCallback(() => {
    const b = boardRef.current?.getBoundingClientRect()
    const h = hudRef.current?.getBoundingClientRect()
    if (!b || !h) return null
    const top = h.top - b.top + 60
    const bottom = h.bottom - b.top - 120
    return { cx: h.left - b.left + h.width / 2, cy: (top + bottom) / 2, w: h.width - 48, h: Math.max(120, bottom - top) }
  }, [])
  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    canvasRef.current?.recolor(INK[theme], INK[next])
    if (color.toLowerCase() === INK[theme]) setColor(INK[next])
    localStorage.setItem('hf-theme', next)
    setTheme(next)
  }
  const resultReady = phase === 'done' && generation?.status === 'SUCCEEDED'
  const canvasDisabledText = usesBase ? '기준 캐릭터' : null
  // 기준 캐릭터 카드 문장: '이 캐릭터가 걷는 모습을 만들어요'(오른쪽에서 동작을 바꾸면 같이 바뀐다)
  const ACTION_DOING = { walk: '걷는', run: '달리는', attack: '공격하는', jump: '점프하는', idle: '가만히 서 있는' }
  const actionDoing = ACTION_DOING[anim.action] ?? `${ACTIONS.find((a) => a.key === anim.action)?.label ?? ''}하는`

  const onUpload = async (file) => {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setAlert({ message: 'PNG, JPG, WebP 이미지만 올릴 수 있어요.' })
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setAlert({ message: '이미지는 5MB 이하만 올릴 수 있어요.' })
      return
    }
    const url = URL.createObjectURL(file)
    try {
      await canvasRef.current.loadImage(url)
      toast('이미지를 스케치로 불러왔어요.')
    } catch (e) {
      setAlert({ message: e.message })
    } finally {
      URL.revokeObjectURL(url)
    }
  }

  // ---------- 생성 ----------
  // freshSeed: 시드를 고정해 두었어도 이번 한 번은 새 시드로(결과 화면의 '다시 만들기')
  const generate = async ({ freshSeed = false } = {}) => {
    if (phase === 'loading') return
    if (!user) {
      setNeedLogin(true)
      return
    }
    const text = prompt.trim()
    const hasSketch = !usesBase && canvasRef.current && !canvasRef.current.isEmpty()
    if (!text && !hasSketch && !usesBase) {
      setAlert({ message: '이미지를 생성하려면 캔버스에 그림을 그리거나 설명을 입력해 주세요.' })
      return
    }
    const usage = user.usage
    if (usage && !usage.unlimited && usage.remaining <= 0) {
      setLimit({ code: 'LIMIT_USER', message: '오늘 생성 횟수를 모두 사용했어요. 내일 다시 만들 수 있어요.' })
      return
    }

    const fd = new FormData()
    fd.append('mode', mode)
    fd.append('prompt', text)
    if (style) fd.append('style', style)
    fd.append('styleLevel', String(level))
    if (seedLocked && seed !== '' && !freshSeed) fd.append('seed', String(seed))
    if (mode === 'SPRITE') {
      fd.append('cols', String(spriteGrid.cols))
      fd.append('rows', String(spriteGrid.rows))
    }
    if (mode === 'ANIMATION') {
      fd.append('action', anim.action)
      fd.append('frames', String(anim.frames))
      if (useBase && baseId) fd.append('baseGenerationId', String(baseId))
    }
    if (hasSketch) fd.append('sketch', await canvasRef.current.toBlob(), 'sketch.png')

    // 새로 만들기 시작하면 예전에 연 작업 주소(?open=)는 비운다: 새로고침해도 엉뚱한 옛 작업이 열리지 않게
    if (params.get('open')) setParams({}, { replace: true })
    setPhase('loading')
    setError('')
    setGeneration({ mode })
    setView('result')
    try {
      const created = await generationApi.create(fd)
      setGeneration(created)
      refresh()
      poll(created.id)
    } catch (e) {
      setPhase('idle')
      setGeneration(null)
      if (e.code?.startsWith('LIMIT_')) setLimit({ code: e.code, message: e.message })
      else if (e.code === 'EMPTY_INPUT') setAlert({ message: e.message })
      else if (e.status === 401) setNeedLogin(true)
      else {
        setPhase('error')
        setError(e.message)
      }
      refresh()
    }
  }

  const changeMode = (m) => {
    setMode(m)
    if (params.get('open')) setParams({}, { replace: true })
    if (phase !== 'loading') {
      setPhase('idle')
      setGeneration(null)
    }
  }

  const busy = phase === 'loading'

  return (
    <div className={`studio create-page-studio ps-contrast ${leftCollapsed ? 'is-left-collapsed' : ''} ${theme === 'light' ? 'is-light' : ''}`}>
      <StudioSide
        onDeleted={(id) => {
          // 지금 보고 있던 결과를 지웠으면 결과 화면을 비우고 스케치로
          if (generation?.id === id) {
            setGeneration(null)
            setPhase('idle')
            setView('sketch')
          }
          // 주소에 남은 ?open= 도 지운다(새로고침하면 지운 작업을 다시 열려고 하지 않도록)
          if (params.get('open') === String(id)) setParams({}, { replace: true })
        }}
        mode={mode} onModeChange={changeMode} busy={busy} reloadKey={`${generation?.id ?? ''}-${generation?.status ?? ''}`} currentId={generation?.id} collapsed={leftCollapsed} onToggle={toggleLeft} guideOpen={guideOpen} theme={theme} onToggleTheme={toggleTheme} />

      <main id="create-workspace" className="st-stage" role="tabpanel" aria-labelledby={`tab-${mode}`}>
        <div className="st-top">
          {/* 결과를 볼 때는 그리기 도구가 쓸모없으니 숨긴다 */}
          {!showResult && (
          <ToolBar
            tool={tool}
            setTool={chooseTool}
            canUndo={hist.canUndo}
            canRedo={hist.canRedo}
            onUndo={toSketch(() => canvasRef.current?.undo())}
            onRedo={toSketch(() => canvasRef.current?.redo())}
            onClear={toSketch(() => canvasRef.current?.clear())}
            onUpload={toSketch(onUpload)}
            disabled={!!canvasDisabledText || busy}
          />
          )}
          {panTip && (
            <div className="st-tip" role="status">
              <LineIcon name="hand" size={16} />
              <span>
                <b>손 도구(H)</b>나 <kbd>Space</kbd>+끌기로 화면을 옮겨요. 그림을 놓치면 <b>화면 맞춤</b>
              </span>
              <button type="button" onClick={() => setPanTip(false)} aria-label="안내 닫기">
                <Icon name="close" size={14} />
              </button>
            </div>
          )}
        </div>

        {/* 화면 전체가 스케치판(보드)이고, 패널 · 도구 막대 · 입력창은 그 위에 떠 있다.
            생성하면 같은 자리에 결과가 뜬다 */}
        <div className="st-area">
        <div
          ref={boardRef}
          className={`st-board ${showResult ? 'is-result' : ''} ${board.hand ? 'is-hand' : ''} ${board.dragging ? 'is-dragging' : ''}`}
        >
          {/* 배율이 걸리는 층: 스케치판과 결과. 떠 있는 버튼 · 입력창은 배율과 상관없이 그대로 */}
          <div className="st-zoom st-canvas" style={gridStyle}>
          <DrawingCanvas ref={canvasRef} tool={tool} size={penSize} color={color} disabled={!!canvasDisabledText || busy || showResult} onHistoryChange={setHist} label="스케치 캔버스" view={board.view} getFocus={getFocus} background={CANVAS[theme]} />
          {!showResult && canvasDisabledText && (
            <div className="st-overlay">
              <figure className="st-base-card">
                <AuthImage id={baseId} variant="thumb" alt="기준 캐릭터" className="st-base" />
                <figcaption>
                  <strong>이 캐릭터가 {actionDoing} 모습을 만들어요</strong>
                  <span>방금 만든 캐릭터로 {anim.frames}컷</span>
                </figcaption>
                <button type="button" className="st-base-off" onClick={() => setUseBase(false)}>
                  <LineIcon name="pencil" size={15} /> 직접 그리기
                </button>
              </figure>
            </div>
          )}

          <OutputPanel
            phase={phase}
            error={error}
            generation={generation}
            show={showResult}
            onRetry={generate}
          />
          </div>
        </div>

        {/* 가운데 칸 위에 떠 있는 것들. 빈 곳의 클릭은 아래 스케치판으로 통과한다 */}
        <div ref={hudRef} className="st-hud" data-guide="draw" aria-busy={busy}>
          {/* 오른쪽 위 모서리: 스케치를 볼 때는 배율, 결과를 볼 때는 애니메이션으로 · 내보내기 · 공유 */}
          <div className="st-corner">
            {!showResult && !usesBase && <ZoomControl zoom={board.view.z} onZoom={board.setZoom} onFit={fitView} />}
            {showResult && resultReady && generation.mode === 'OBJECT' && (
              <button
                type="button"
                className="tb-pill"
                title="이 결과를 기준 캐릭터로 애니메이션 만들기"
                onClick={() => {
                  setBaseId(generation.id)
                  setUseBase(true)
                  changeMode('ANIMATION')
                  toast('이 결과를 기준 캐릭터로 애니메이션을 만들어요.')
                }}
              >
                <Icon name="film" size={14} /> 애니메이션으로
              </button>
            )}
            {showResult && resultReady && <ResultActions generation={generation} onShareChange={setGeneration} />}
          </div>

          <div className="st-viewbar" data-guide="output">
            {hasResult ? (
              <div className="st-view" role="tablist" aria-label="보기">
                <button type="button" role="tab" aria-selected={!showResult} className={!showResult ? 'is-on' : ''} onClick={() => setView('sketch')}>
                  스케치
                </button>
                <button type="button" role="tab" aria-selected={showResult} className={showResult ? 'is-on' : ''} onClick={() => setView('result')}>
                  {busy && <span className="st-dot" aria-hidden />}
                  결과
                </button>
              </div>
            ) : null}
            {mode === 'ANIMATION' && baseId && !showResult && (
              // 직접 그리는 중: 기준 캐릭터로 돌아가는 단추(썸네일 + 글자)
              !useBase && (
                <button type="button" className="st-base-on" onClick={() => setUseBase(true)}>
                  <AuthImage id={baseId} variant="thumb" alt="" className="st-base-mini" />
                  기준 캐릭터로 만들기
                </button>
              )
            )}
          </div>


          {/* 결과를 보는 동안에는 입력창을 접고, 고치기 · 다시 만들기만 남긴다. 스케치로 돌아가면 입력창이 다시 나온다 */}
          {showResult ? (
            !busy && (
              <div className="st-after" role="group" aria-label="결과 다음 단계">
                <button type="button" className="st-after-btn" onClick={() => setView('sketch')}>
                  <Icon name="pencil" size={14} /> 고치기
                </button>
                <button type="button" className="st-after-btn is-primary" onClick={() => generate({ freshSeed: true })} title="같은 스케치 · 설명으로, 시드만 새로 뽑아요">
                  <Icon name="redo" size={14} /> 다시 만들기
                </button>
              </div>
            )
          ) : (
            <PromptPanel mode={mode} prompt={prompt} setPrompt={setPrompt} onGenerate={generate} busy={busy} ready={!!prompt.trim() || !hist.empty || usesBase} loggedIn={!!user} onNeedLogin={() => setNeedLogin(true)} />
          )}
        </div>
        </div>
      </main>

      <Inspector
        ink={INK[theme]}
        mode={mode}
        spriteGrid={spriteGrid}
        setSpriteGrid={setSpriteGrid}
        anim={anim}
        setAnim={setAnim}
        style={style}
        setStyle={setStyle}
        level={level}
        setLevel={setLevel}
        seed={seed}
        setSeed={setSeed}
        seedLocked={seedLocked}
        setSeedLocked={setSeedLocked}
        penSize={penSize}
        setPenSize={setPenSize}
        color={color}
        setColor={setColor}
        setTool={pickTool}
        brushDisabled={!!canvasDisabledText || busy}
        showBrush={!showResult}
      />

      <AlertModal open={!!alert} onClose={() => setAlert(null)} message={alert?.message} />

      <Modal open={!!limit} onClose={() => setLimit(null)} title="오늘은 여기까지!" tone="dark" size="sm">
        <div className="limit-body">
          <div className="limit-icon" aria-hidden>
            <Icon name="sparkle" size={28} fill="currentColor" stroke={0} />
          </div>
          <p>{limit?.message}</p>
          <p className="limit-sub">생성 횟수는 매일 자정(한국 시간)에 다시 채워져요. 실패한 생성은 횟수에서 빠져요.</p>
          <div className="limit-actions">
            <button type="button" className="btn btn-ghost-dark btn-block" onClick={() => setLimit(null)}>
              확인
            </button>
          </div>
        </div>
      </Modal>

      <Modal open={needLogin} onClose={() => setNeedLogin(false)} title="로그인이 필요해요" tone="dark" size="sm">
        <div className="limit-body">
          <p>이미지 생성과 추천은 회원만 이용할 수 있어요. 데모 계정으로 바로 둘러볼 수도 있어요.</p>
          <div className="limit-actions">
            <button type="button" className="btn btn-primary btn-block" onClick={() => navigate('/login?next=/create')}>
              로그인 / 데모 계정
            </button>
            <button type="button" className="btn btn-ghost-dark btn-block" onClick={() => navigate('/signup')}>
              회원가입
            </button>
          </div>
        </div>
      </Modal>

      <Guide open={guideOpen} onClose={closeGuide} />
    </div>
  )
}
