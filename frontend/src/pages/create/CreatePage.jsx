import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { authApi, generationApi } from '../../api'
import { AuthImage } from '../../components/common'
import Icon from '../../components/Icon'
import Modal, { AlertModal } from '../../components/Modal'
import { useAuth } from '../../store/auth'
import { toast } from '../../store/ui'
import CreateHeader from '../../features/create/CreateHeader'
import PromptPanel from '../../features/create/PromptPanel'
import DrawingCanvas from '../../features/create/canvas/DrawingCanvas'
import ToolBar from '../../features/create/canvas/ToolBar'
import Guide from '../../features/create/guide/Guide'
import OutputPanel from '../../features/create/output/OutputPanel'
import StyleSeedPanel from '../../features/create/output/StyleSeedPanel'
import { CANVAS_DISABLED_TEXT, GUIDE_LOCAL_KEY, LAST_OBJECT_KEY, MODES } from '../../features/create/constants'
import '../../features/create/create.css'

const POLL_MS = 1000
const POLL_MAX = 240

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
  const [color, setColor] = useState('#111111')
  const [hist, setHist] = useState({ canUndo: false, canRedo: false })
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
        if (g.hasSketch && g.mode === 'OBJECT') {
          try {
            const res = await generationApi.image(g.id, 'sketch')
            const url = URL.createObjectURL(res.data)
            await canvasRef.current?.loadImage(url)
            URL.revokeObjectURL(url)
          } catch {
            /* 스케치 복원 실패는 무시 */
          }
        }
        toast('작업을 다시 열었어요. 프롬프트·스타일·시드가 복원됐어요.')
      })
      .catch((e) => toast(e.message, 'error'))
    return () => {
      alive = false
    }
  }, [openId, user, poll])

  // ---------- 캔버스 단축키 ----------
  useEffect(() => {
    const onKey = (e) => {
      if (!(e.ctrlKey || e.metaKey)) return
      const tag = document.activeElement?.tagName
      if (tag === 'TEXTAREA' || tag === 'INPUT') return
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

  const canvasDisabledText =
    CANVAS_DISABLED_TEXT[mode] || (mode === 'ANIMATION' && useBase && baseId ? '직전 Object 결과를 기준 캐릭터로 사용합니다.' : null)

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
  const generate = async () => {
    if (phase === 'loading') return
    if (!user) {
      setNeedLogin(true)
      return
    }
    const text = prompt.trim()
    const sketchUsable = mode === 'OBJECT' || (mode === 'ANIMATION' && !(useBase && baseId))
    const hasSketch = sketchUsable && canvasRef.current && !canvasRef.current.isEmpty()
    if (mode === 'OBJECT' && !text && !hasSketch) {
      setAlert({ message: '이미지를 생성하려면 캔버스에 그림을 그리거나 설명을 입력해 주세요.' })
      return
    }
    if (mode !== 'OBJECT' && !text) {
      setAlert({ message: '이미지를 생성하려면 설명을 입력해 주세요.' })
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
    if (seedLocked && seed !== '') fd.append('seed', String(seed))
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

    setPhase('loading')
    setError('')
    setGeneration({ mode })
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
    <div className="create-page">
      <CreateHeader mode={mode} onModeChange={changeMode} onGuide={() => setGuideOpen(true)} busy={busy} />
      {user?.demo && (
        <p className="create-demo-note">
          데모 계정으로 둘러보는 중이에요. 하루 생성 횟수는 방문자 모두가 함께 써요. <Link to="/signup">회원가입</Link>하면 나만의 작업함이 생겨요.
        </p>
      )}

      <main id="create-workspace" className="create-grid" role="tabpanel" aria-labelledby={`tab-${mode}`}>
        {/* 1. Drawing Area */}
        <section className="panel panel-draw" aria-labelledby="draw-title">
          <header className="panel-head">
            <h2 id="draw-title">
              Drawing Area <span>드로잉영역</span>
            </h2>
            {mode === 'ANIMATION' && baseId && (
              <label className="base-toggle">
                <input type="checkbox" checked={useBase} onChange={(e) => setUseBase(e.target.checked)} />
                <span>직전 Object 결과를 기준 캐릭터로</span>
              </label>
            )}
          </header>
          <div className="canvas-wrap" data-guide="draw">
            <DrawingCanvas
              ref={canvasRef}
              tool={tool}
              size={penSize}
              color={color}
              disabled={!!canvasDisabledText || busy}
              onHistoryChange={setHist}
              label="스케치 캔버스"
            />
            {canvasDisabledText && (
              <div className="canvas-overlay">
                {mode === 'ANIMATION' && baseId ? <AuthImage id={baseId} variant="thumb" alt="기준 캐릭터" className="base-thumb" /> : <Icon name={mode === 'UI' ? 'layout' : 'grid'} size={36} stroke={1.4} />}
                <p>{canvasDisabledText}</p>
              </div>
            )}
          </div>
          <div className="tool-area">
            <span className="tool-area-label">Tool Area 작업영역</span>
            <ToolBar
              tool={tool}
              setTool={setTool}
              size={penSize}
              setSize={setPenSize}
              color={color}
              setColor={setColor}
              canUndo={hist.canUndo}
              canRedo={hist.canRedo}
              onUndo={() => canvasRef.current?.undo()}
              onRedo={() => canvasRef.current?.redo()}
              onClear={() => canvasRef.current?.clear()}
              onUpload={onUpload}
              disabled={!!canvasDisabledText || busy}
            />
          </div>
        </section>

        {/* 2. Prompt */}
        <section className="panel panel-prompt" aria-labelledby="prompt-title">
          <header className="panel-head">
            <h2 id="prompt-title">
              Prompt <span>입력영역</span>
            </h2>
            {user && (
              <Link to="/create/history" className="history-link">
                <Icon name="folder" size={16} /> 내 작업함
              </Link>
            )}
          </header>
          <PromptPanel
            mode={mode}
            prompt={prompt}
            setPrompt={setPrompt}
            onGenerate={generate}
            busy={busy}
            loggedIn={!!user}
            onNeedLogin={() => setNeedLogin(true)}
            spriteGrid={spriteGrid}
            setSpriteGrid={setSpriteGrid}
            anim={anim}
            setAnim={setAnim}
          />
        </section>

        {/* 3. Output */}
        <section className="panel panel-output" aria-labelledby="output-title" aria-busy={busy}>
          <header className="panel-head">
            <h2 id="output-title">
              Image output area <span>이미지 출력영역</span>
            </h2>
            {generation?.provider && phase === 'done' && <span className="provider-tag">{generation.provider.split(':')[0]}</span>}
          </header>
          <OutputPanel
            phase={phase}
            error={error}
            generation={generation}
            onRetry={generate}
            onShareChange={setGeneration}
            onUseAsBase={() => {
              setBaseId(generation.id)
              setUseBase(true)
              changeMode('ANIMATION')
              toast('이 결과를 기준 캐릭터로 애니메이션을 만들어요.')
            }}
          />
          <StyleSeedPanel
            style={style}
            setStyle={setStyle}
            level={level}
            setLevel={setLevel}
            seed={seed}
            setSeed={setSeed}
            seedLocked={seedLocked}
            setSeedLocked={setSeedLocked}
          />
        </section>
      </main>

      <AlertModal open={!!alert} onClose={() => setAlert(null)} message={alert?.message} />

      <Modal open={!!limit} onClose={() => setLimit(null)} title="오늘은 여기까지!" tone="dark" size="sm">
        <div className="limit-body">
          <div className="limit-icon" aria-hidden>
            <Icon name="sparkle" size={28} fill="currentColor" stroke={0} />
          </div>
          <p>{limit?.message}</p>
          <p className="limit-sub">생성 횟수는 매일 자정(한국 시간)에 다시 채워져요. 실패한 생성은 횟수에서 빠져요.</p>
          <div className="limit-actions">
            {limit?.code === 'LIMIT_USER' && user?.tier !== 'SUBSCRIBER' && (
              <button type="button" className="btn btn-purple btn-block" onClick={() => navigate('/store/subscribe')}>
                구독하고 생성 횟수 늘리기
              </button>
            )}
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
