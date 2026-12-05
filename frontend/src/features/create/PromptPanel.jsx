import { useEffect, useRef, useState } from 'react'
import { generationApi } from '../../api'
import Icon from '../../components/Icon'
import LineIcon from './LineIcon'
import { toast } from '../../store/ui'
import { MAX_PROMPT, PLACEHOLDERS } from './constants'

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
        <LineIcon name="idea" size={14} />
        <span>{state === 'done' ? '다시 추천' : '추천'}</span>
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

/**
 * 보드 아래쪽에 떠 있는 작은 입력창.
 * 한 줄 설명 입력 · 추천 · 예시 · 글자 수 · 생성하기 버튼을 한 상자에 둔다.
 */
export default function PromptPanel({ mode, prompt, setPrompt, onGenerate, busy, ready, loggedIn, onNeedLogin }) {
  const placeholder = PLACEHOLDERS[mode]
  const inputRef = useRef(null)

  // 한 줄로 시작해 내용만큼 늘어난다(최대 5줄 정도, 그 뒤로는 스크롤)
  useEffect(() => {
    const el = inputRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 150)}px`
  }, [prompt])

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
    <div className="cp">
      <label htmlFor="user-text" className="sr-only">
        만들고 싶은 이미지 설명
      </label>
      <textarea
        id="user-text"
        className="cp-input"
        data-guide="prompt"
        ref={inputRef}
        rows={2}
        value={prompt}
        maxLength={MAX_PROMPT}
        placeholder="만들고 싶은 모습을 적어 주세요"
        onChange={(e) => setPrompt(e.target.value)}
        onKeyDown={onKeyDown}
        aria-describedby="charCount"
      />
      <div className="cp-foot">
        <Recommend prompt={prompt} mode={mode} onPick={setPrompt} loggedIn={loggedIn} onNeedLogin={onNeedLogin} />
        {!prompt && (
          <button type="button" className="prompt-link" onClick={() => setPrompt(placeholder)} aria-label="예시 문장 넣기 (Tab)">
            예시
          </button>
        )}
        <span id="charCount" className="cp-count" aria-live="polite" title="Ctrl+Enter로 바로 생성할 수 있어요">
          {/* 거의 다 찼을 때만 글자 수를 보여 준다 */}
          {prompt.length >= MAX_PROMPT - 50 && `${prompt.length}/${MAX_PROMPT}`}
        </span>
        <button type="button" className={`cp-go ${ready ? 'is-ready' : ''}`} onClick={onGenerate} disabled={busy} data-guide="generate">
          <LineIcon name="spark" size={19} />
          {busy ? '생성 중…' : '생성하기'}
        </button>
      </div>
    </div>
  )
}
