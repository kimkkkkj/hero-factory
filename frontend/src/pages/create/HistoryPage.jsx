import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { generationApi, saveBlob } from '../../api'
import { AuthImage } from '../../components/common'
import useAuthImage from '../../hooks/useAuthImage'
import { MODE_LABEL } from '../../utils/format'
import { toast } from '../../store/ui'
import { MODES } from '../../features/create/constants'
import StudioSide, { ConfirmDelete, ModeIcon } from '../../features/create/StudioSide'
import LineIcon from '../../features/create/LineIcon'
import { ago, dayGroup, sketchTitle } from '../../features/create/workItem'
import '../../features/create/studio.css'
import './work.css'

const PAGE_SIZE = 24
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

function Thumb({ g, playing }) {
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

/**
 * 작업함: 생성 화면과 같은 틀(왼쪽 패널 · 라이트/다크)에 만든 결과를 날짜별 카드 격자로 모아 둔다.
 * 위에서 모드로 거르고 설명으로 찾는다. 끝까지 내리면 다음 것을 이어서 불러온다.
 * 카드를 누르면 생성 화면에서 다시 열고, 마우스를 올리면 받기 · 지우기가 나온다.
 */
export default function HistoryPage() {
  const navigate = useNavigate()
  const [theme, setTheme] = useState(() => (localStorage.getItem('hf-theme') === 'light' ? 'light' : 'dark'))
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('hf-left-collapsed') === '1')
  const [mode, setMode] = useState('ALL')
  const [text, setText] = useState('')
  const [q, setQ] = useState('')
  const [items, setItems] = useState(null)
  const [total, setTotal] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  const [error, setError] = useState('')
  const [asking, setAsking] = useState(null)
  const [removing, setRemoving] = useState(false)
  const [hover, setHover] = useState(null)
  // 여러 개 지우기: 카드 왼쪽 위 체크를 누르면 고르기가 시작되고(그때부터는 카드를 눌러도 고른다), 위 막대에서 한 번에 지운다
  const [picked, setPicked] = useState(() => new Set())
  const selecting = picked.size > 0
  const searchRef = useRef(null)
  const [askingMany, setAskingMany] = useState(false)
  const nextPage = useRef(0)
  const req = useRef(0)
  const busy = useRef(false)
  const sentinel = useRef(null)
  const scroller = useRef(null)

  // 검색: 입력을 멈추고 0.3초 뒤에 찾는다
  useEffect(() => {
    const t = setTimeout(() => setQ(text.trim()), 300)
    return () => clearTimeout(t)
  }, [text])

  const load = useCallback(
    async (reset) => {
      if (busy.current && !reset) return
      const id = ++req.current
      busy.current = true
      const page = reset ? 0 : nextPage.current
      try {
        const d = await generationApi.list({ mode, q: q || undefined, page, size: PAGE_SIZE })
        if (id !== req.current) return
        setItems((prev) => (reset || !prev ? d.items : [...prev, ...d.items.filter((x) => !prev.some((p) => p.id === x.id))]))
        setTotal(d.totalElements ?? d.items.length)
        nextPage.current = page + 1
        setHasMore(page + 1 < (d.totalPages ?? 1))
        setError('')
      } catch (e) {
        if (id === req.current) setError(e.message)
      } finally {
        if (id === req.current) busy.current = false
      }
    },
    [mode, q],
  )

  // 거르기 · 검색어가 바뀌면 처음부터(고른 것도 비운다)
  useEffect(() => {
    setItems(null)
    setPicked(new Set())
    scroller.current?.scrollTo(0, 0)
    load(true)
  }, [load])

  // 끝(보이지 않는 표시)이 화면에 들어오면 다음 쪽
  useEffect(() => {
    const el = sentinel.current
    if (!el || !hasMore) return undefined
    const io = new IntersectionObserver((es) => es[0].isIntersecting && load(false), { root: scroller.current, rootMargin: '400px' })
    io.observe(el)
    return () => io.disconnect()
  }, [hasMore, load, items])

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    localStorage.setItem('hf-theme', next)
    setTheme(next)
  }
  const toggleLeft = () =>
    setCollapsed((v) => {
      localStorage.setItem('hf-left-collapsed', v ? '0' : '1')
      return !v
    })

  const download = async (g) => {
    try {
      const res = await generationApi.image(g.id, 'result')
      saveBlob(res.data, `herofactory-${g.mode.toLowerCase()}-${g.id}.png`)
    } catch (e) {
      toast(e.message || '받지 못했어요.', 'error')
    }
  }

  const remove = async () => {
    setRemoving(true)
    try {
      await generationApi.remove(asking.id)
      setItems((list) => list.filter((x) => x.id !== asking.id))
      setTotal((t) => Math.max(0, t - 1))
    } catch (e) {
      toast(e.message || '지우지 못했어요.', 'error')
    } finally {
      setRemoving(false)
      setAsking(null)
    }
  }

  // 만드는 중인 것은 끝나야 지울 수 있다(서버가 막는다)
  const deletable = (g) => g.status === 'SUCCEEDED' || g.status === 'FAILED'
  const togglePick = (g) =>
    deletable(g) &&
    setPicked((s) => {
      const n = new Set(s)
      if (n.has(g.id)) n.delete(g.id)
      else n.add(g.id)
      return n
    })
  const all = (items || []).filter(deletable)
  const allPicked = all.length > 0 && all.every((g) => picked.has(g.id))
  const stopSelecting = () => setPicked(new Set())

  // '/' 를 누르면 검색칸으로(입력 중일 때는 제외)
  useEffect(() => {
    const onKey = (e) => {
      const t = e.target
      if (e.key !== '/' || t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable) return
      e.preventDefault()
      searchRef.current?.focus()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  // 고르는 중 Esc: 고르기 그만
  useEffect(() => {
    if (!selecting) return undefined
    const onKey = (e) => e.key === 'Escape' && !askingMany && setPicked(new Set())
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [selecting, askingMany])

  const removeMany = async () => {
    setRemoving(true)
    const ids = [...picked]
    const res = await Promise.allSettled(ids.map((id) => generationApi.remove(id)))
    const gone = new Set(ids.filter((_, i) => res[i].status === 'fulfilled'))
    setItems((list) => list.filter((x) => !gone.has(x.id)))
    setTotal((t) => Math.max(0, t - gone.size))
    if (gone.size < ids.length) toast(`${ids.length - gone.size}개는 지우지 못했어요.`, 'error')
    setRemoving(false)
    setAskingMany(false)
    stopSelecting()
  }

  // 날짜 묶음: [['오늘', [...]], ['어제', [...]], ...] (목록이 이미 최신순이라 순서대로 모으면 된다)
  const groups = []
  for (const g of items || []) {
    const name = dayGroup(g.createdAt)
    if (groups.at(-1)?.[0] !== name) groups.push([name, []])
    groups.at(-1)[1].push(g)
  }

  return (
    <div className={`studio ps-contrast wk-studio ${collapsed ? 'is-left-collapsed' : ''} ${theme === 'light' ? 'is-light' : ''}`}>
      <StudioSide place="work" mode={null} onModeChange={(m) => navigate(`/create?mode=${m}`)} busy={false} collapsed={collapsed} onToggle={toggleLeft} theme={theme} onToggleTheme={toggleTheme} />

      <main className="wk-main">
        <header className="wk-head">
          {selecting ? (
            // 고르는 중: 제목 줄만 '고른 것' 줄로 바뀐다(아래 거르기 · 검색 줄은 그대로라 화면이 움직이지 않는다)
            <div className="wk-titlerow is-select" role="toolbar" aria-label="고른 결과">
              <button type="button" className="wk-icon" onClick={stopSelecting} aria-label="고르기 그만" title="그만(Esc)">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                  <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />
                </svg>
              </button>
              <h1>{picked.size}개 선택</h1>
              <button type="button" className="wk-link" onClick={() => setPicked(allPicked ? new Set() : new Set(all.map((g) => g.id)))}>
                {allPicked ? '선택 해제' : `모두 선택`}
              </button>
              <button type="button" className="wk-del-btn" onClick={() => setAskingMany(true)} aria-label={`${picked.size}개 지우기`}>
                <LineIcon name="trash" size={16} stroke={2} />
                지우기
              </button>
            </div>
          ) : (
            <div className="wk-titlerow">
              <h1>
                작업함
                {items && <span className="wk-count">{total}</span>}
              </h1>
            </div>
          )}
          <div className="wk-bar">
            <div className="in-seg wk-seg" role="tablist" aria-label="모드로 거르기">
              <button type="button" role="tab" aria-selected={mode === 'ALL'} className={mode === 'ALL' ? 'is-on' : ''} onClick={() => setMode('ALL')}>
                전체
              </button>
              {MODES.map((m) => (
                <button key={m.key} type="button" role="tab" aria-selected={mode === m.key} className={mode === m.key ? 'is-on' : ''} onClick={() => setMode(m.key)}>
                  <ModeIcon mode={m.key} size={15} />
                  {MODE_LABEL[m.key]}
                </button>
              ))}
            </div>
            <label className="wk-find">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                <circle cx="11" cy="11" r="6.5" />
                <path d="m16 16 4 4" />
              </svg>
              <input
                ref={searchRef}
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => e.key === 'Escape' && setText('')}
                placeholder="검색"
                aria-label="설명으로 검색"
              />
            </label>
          </div>
        </header>

        <div className="wk-scroll" ref={scroller}>
          {error && !items && (
            <div className="wk-empty">
              <p>{error}</p>
              <button type="button" className="wk-btn" onClick={() => load(true)}>
                다시 불러오기
              </button>
            </div>
          )}

          {!error && !items && (
            <ul className="wk-grid" aria-hidden>
              {Array.from({ length: 10 }, (_, i) => (
                <li key={i} className="wk-card">
                  <span className="wk-thumb skeleton" />
                  <span className="wk-skel skeleton" />
                </li>
              ))}
            </ul>
          )}

          {items && items.length === 0 && (
            <div className="wk-empty">
              {q ? (
                <p>‘{q}’에 맞는 결과가 없어요.</p>
              ) : (
                <>
                  <p>{mode === 'ALL' ? '아직 만든 결과가 없어요.' : `${MODE_LABEL[mode]}로 만든 결과가 없어요.`}</p>
                  <Link to={mode === 'ALL' ? '/create' : `/create?mode=${mode}`} className="wk-btn is-primary">
                    <LineIcon name="spark" size={16} /> 만들러 가기
                  </Link>
                </>
              )}
            </div>
          )}

          {groups.map(([name, list]) => (
            <section key={name} className="wk-group" aria-label={name}>
              <h2 className="wk-day">{name}</h2>
              <ul className="wk-grid">
                {list.map((g) => {
                  const title = g.prompt || sketchTitle(g, false)
                  const done = g.status === 'SUCCEEDED'
                  return (
                    <li
                      key={g.id}
                      className={`wk-card ${selecting ? 'is-selecting' : ''} ${picked.has(g.id) ? 'is-picked' : ''}`}
                      onMouseEnter={() => setHover(g.id)}
                      onMouseLeave={() => setHover((h) => (h === g.id ? null : h))}
                    >
                      <button
                        type="button"
                        className="wk-open"
                        onClick={() => (selecting ? togglePick(g) : navigate(`/create?open=${g.id}`))}
                        title={selecting ? undefined : g.prompt || title}
                        aria-pressed={selecting ? picked.has(g.id) : undefined}
                      >
                        <span className="wk-thumb">
                          <Thumb g={g} playing={hover === g.id} />
                        </span>
                      </button>
                      {deletable(g) && (
                        <button type="button" className="wk-pick" onClick={() => togglePick(g)} role="checkbox" aria-checked={picked.has(g.id)} aria-label="선택">
                          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                            {/* 끝이 둥근 체크: 짧은 쪽은 살짝 휘어 내려오고, 긴 쪽은 부드럽게 올라간다 */}
                            <path d="M5.8 12.6c1.3 1.1 2.5 2.3 3.7 3.7 2.2-3.2 4.9-6.1 8.7-8.6" />
                          </svg>
                        </button>
                      )}
                      <div className="wk-foot">
                        <button type="button" className="wk-text" onClick={() => (selecting ? togglePick(g) : navigate(`/create?open=${g.id}`))} tabIndex={-1}>
                          <span className="wk-title">{title}</span>
                          <span className="wk-meta">
                            {MODE_LABEL[g.mode]} · {ago(g.createdAt)}
                          </span>
                        </button>
                        {!selecting && (
                          <div className="wk-tools">
                            {done && (
                              <button type="button" onClick={() => download(g)} aria-label="PNG로 받기" title="PNG로 받기">
                                <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                                  <path d="M12 4.5V15M7.8 10.8 12 15l4.2-4.2M4.5 15.5v1.8a2.7 2.7 0 0 0 2.7 2.7h9.6a2.7 2.7 0 0 0 2.7-2.7v-1.8" />
                                </svg>
                              </button>
                            )}
                            {deletable(g) && (
                              <button type="button" className="is-del" onClick={() => setAsking(g)} aria-label="이 결과 지우기" title="지우기">
                                <LineIcon name="trash" size={17} stroke={1.9} />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}

          {items && hasMore && (
            <div ref={sentinel} className="wk-more" aria-hidden>
              <span className="op-spin" />
            </div>
          )}
        </div>
      </main>

      <ConfirmDelete item={asking} busy={removing} onCancel={() => setAsking(null)} onConfirm={remove} />
      <ConfirmDelete
        item={askingMany ? { id: 0 } : null}
        title={`${picked.size}개를 지울까요?`}
        label={`고른 결과 ${picked.size}개`}
        busy={removing}
        onCancel={() => setAskingMany(false)}
        onConfirm={removeMany}
      />
    </div>
  )
}
