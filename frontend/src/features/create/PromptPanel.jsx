import { useEffect, useRef, useState } from 'react'
import { generationApi } from '../../api'
import Icon from '../../components/Icon'
import { toast } from '../../store/ui'
import LegacyIcon from './LegacyIcon'
import { ACTIONS, MAX_PROMPT, PLACEHOLDERS } from './constants'

function copy(text) {
  return navigator.clipboard?.writeText(text).then(
    () => toast('복사했어요.', 'success'),
    () => toast('복사하지 못했어요.', 'error'),
  )
}

/** 추천 문장: 글자 수 줄 왼쪽의 작은 버튼으로 받고, 입력칸 위에 떠서 보여 준다(레이아웃을 밀지 않게). */
function Recommend({ prompt, mode, onPick, loggedIn, onNeedLogin }) {
  const [items, setItems] = useState([])
  const [state, setState] = useState('idle')
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false)
    const key = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', key)
    }
  }, [open])

  const load = async () => {
    if (!loggedIn) return onNeedLogin()
    setOpen(true)
    setState('loading')
    setError('')
    try {
      const res = await generationApi.recommend(prompt, mode)
      setItems(res.suggestions)
      setState('done')
    } catch (e) {
      setError(e.message)
      setState('error')
    }
  }

  return (
    <div className="recommend" ref={ref} data-guide="recommend">
      <button type="button" className="prompt-link" onClick={load} disabled={state === 'loading'} aria-expanded={open}>
        <Icon name="sparkle" size={12} /> {state === 'done' ? '다시 추천' : '추천 받기'}
      </button>
      {open && (
        <div className="recommend-pop" role="dialog" aria-label="추천 문장">
          <p className="recommend-title">설명을 게임 리소스에 맞게 다듬었어요. 누르면 입력칸에 들어가요.</p>
          {state === 'loading' && (
            <ul className="recommend-list" aria-busy="true">
              {[0, 1, 2].map((i) => <li key={i} className="recommend-skeleton" />)}
            </ul>
          )}
          {state === 'error' && <p className="recommend-error" role="alert">{error}</p>}
          {state === 'done' && (
            <ul className="recommend-list">
              {items.map((s, i) => (
                <li key={i}>
                  <button type="button" className="recommend-item" onClick={() => { onPick(s); setOpen(false) }}>
                    {s}
                  </button>
                  <button type="button" className="recommend-copy" aria-label="추천 문장 복사" onClick={() => copy(s)}>
                    <Icon name="copy" size={14} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}

export default function PromptPanel({ mode, prompt, setPrompt, onGenerate, loggedIn, onNeedLogin, spriteGrid, setSpriteGrid, anim, setAnim }) {
  const placeholder = PLACEHOLDERS[mode]

  const onKeyDown = (e) => {
    // 비어 있을 때 Tab을 누르면 예시 문장이 들어간다.
    if (e.key === 'Tab' && !e.shiftKey && !prompt) {
      e.preventDefault()
      setPrompt(placeholder)
    }
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault()
      onGenerate()
    }
  }

  return (
    <>
      {mode === 'SPRITE' && (
        <div className="mode-options" aria-label="스프라이트 시트 옵션">
          <span className="opt-label">격자</span>
          <select className="dark-select" value={spriteGrid.cols} onChange={(e) => setSpriteGrid({ ...spriteGrid, cols: Number(e.target.value) })} aria-label="가로 칸 수">
            {[2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n}칸</option>)}
          </select>
          <span aria-hidden>×</span>
          <select className="dark-select" value={spriteGrid.rows} onChange={(e) => setSpriteGrid({ ...spriteGrid, rows: Number(e.target.value) })} aria-label="세로 줄 수">
            {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n}줄</option>)}
          </select>
          <span className="opt-hint">줄마다 걷기·달리기·점프·공격·대기 동작</span>
        </div>
      )}
      {mode === 'ANIMATION' && (
        <div className="mode-options" aria-label="애니메이션 옵션">
          <span className="opt-label">동작</span>
          <div className="chips" role="radiogroup" aria-label="동작 선택">
            {ACTIONS.map((a) => (
              <button key={a.key} type="button" role="radio" aria-checked={anim.action === a.key} className="chip" onClick={() => setAnim({ ...anim, action: a.key })}>
                {a.label}
              </button>
            ))}
          </div>
          <span className="opt-label">프레임</span>
          <select className="dark-select" value={anim.frames} onChange={(e) => setAnim({ ...anim, frames: Number(e.target.value) })} aria-label="프레임 수">
            <option value={4}>4</option>
            <option value={8}>8</option>
          </select>
        </div>
      )}

      <label htmlFor="user-text" className="promtxt">
        어떤이미지를 원하시나요? 원하시는 이미지의 세부사항을 입력하세요.
      </label>
      <textarea
        id="user-text"
        data-guide="prompt"
        value={prompt}
        maxLength={MAX_PROMPT}
        placeholder={`텍스트를 입력하세요 (예: ${placeholder})`}
        onChange={(e) => setPrompt(e.target.value)}
        onKeyDown={onKeyDown}
        aria-describedby="charCount"
      />
      <div className="count-row">
        <Recommend prompt={prompt} mode={mode} onPick={setPrompt} loggedIn={loggedIn} onNeedLogin={onNeedLogin} />
        {!prompt && (
          <button type="button" className="prompt-link" onClick={() => setPrompt(placeholder)} aria-label="예시 문장 넣기 (Tab)">
            <kbd>tab</kbd> 예시 넣기
          </button>
        )}
        <span id="charCount" aria-live="polite" title="Ctrl+Enter로 바로 생성할 수 있어요">
          {prompt.length}/{MAX_PROMPT} <LegacyIcon name="i" size={10} />
        </span>
      </div>
    </>
  )
}
