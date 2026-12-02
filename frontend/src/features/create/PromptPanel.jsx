import { useState } from 'react'
import { generationApi } from '../../api'
import Icon from '../../components/Icon'
import { toast } from '../../store/ui'
import { ACTIONS, MAX_PROMPT, PLACEHOLDERS } from './constants'

function copy(text) {
  return navigator.clipboard?.writeText(text).then(
    () => toast('복사했어요.', 'success'),
    () => toast('복사하지 못했어요.', 'error'),
  )
}

/** 원본 Recommendation 영역: 추천 문장 3개, 클릭하면 입력칸에 들어가고 복사 아이콘으로 복사. */
function Recommendations({ prompt, mode, onPick, loggedIn, onNeedLogin }) {
  const [items, setItems] = useState([])
  const [state, setState] = useState('idle')
  const [error, setError] = useState('')

  const load = async () => {
    if (!loggedIn) return onNeedLogin()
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
    <section className="recommend" data-guide="recommend" aria-labelledby="rec-title">
      <div className="recommend-head">
        <h3 id="rec-title">
          Recommendation <span>추천</span>
        </h3>
        <button type="button" className="btn btn-sm btn-ghost-dark" onClick={load} disabled={state === 'loading'}>
          <Icon name="sparkle" size={14} /> {state === 'done' ? '다시 추천' : '추천 받기'}
        </button>
      </div>
      {state === 'idle' && <p className="recommend-empty">설명을 입력하고 추천을 받으면 게임 리소스에 맞게 다듬은 문장을 보여 드려요.</p>}
      {state === 'loading' && (
        <ul className="recommend-list" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <li key={i} className="recommend-skeleton" />
          ))}
        </ul>
      )}
      {state === 'error' && (
        <p className="recommend-empty error" role="alert">
          {error}
        </p>
      )}
      {state === 'done' && (
        <ul className="recommend-list">
          {items.map((s, i) => (
            <li key={i}>
              <button type="button" className="recommend-item" onClick={() => onPick(s)} title="클릭하면 입력칸에 넣어요">
                {s}
              </button>
              <button type="button" className="icon-btn recommend-copy" aria-label="추천 문장 복사" onClick={() => copy(s)}>
                <Icon name="copy" size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default function PromptPanel({
  mode,
  prompt,
  setPrompt,
  onGenerate,
  busy,
  loggedIn,
  onNeedLogin,
  spriteGrid,
  setSpriteGrid,
  anim,
  setAnim,
}) {
  const placeholder = PLACEHOLDERS[mode]

  const onKeyDown = (e) => {
    // 원본의 "tab" 힌트: 비어 있을 때 Tab을 누르면 예시 문장이 입력된다.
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
    <div className="prompt-panel">
      {mode === 'SPRITE' && (
        <div className="mode-options" aria-label="스프라이트 시트 옵션">
          <span className="opt-label">격자</span>
          <label>
            <span className="sr-only">가로 칸 수</span>
            <select className="dark-select" value={spriteGrid.cols} onChange={(e) => setSpriteGrid({ ...spriteGrid, cols: Number(e.target.value) })}>
              {[2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={n}>{n}칸</option>
              ))}
            </select>
          </label>
          <span aria-hidden>×</span>
          <label>
            <span className="sr-only">세로 줄 수</span>
            <select className="dark-select" value={spriteGrid.rows} onChange={(e) => setSpriteGrid({ ...spriteGrid, rows: Number(e.target.value) })}>
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={n}>{n}줄</option>
              ))}
            </select>
          </label>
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
          <label className="frames">
            <span className="opt-label">프레임</span>
            <select className="dark-select" value={anim.frames} onChange={(e) => setAnim({ ...anim, frames: Number(e.target.value) })}>
              <option value={4}>4</option>
              <option value={8}>8</option>
            </select>
          </label>
        </div>
      )}

      <label htmlFor="prompt-input" className="prompt-label">
        어떤 이미지를 원하시나요? 원하시는 이미지의 세부사항을 입력하세요.
      </label>
      <div className="prompt-box" data-guide="prompt">
        <textarea
          id="prompt-input"
          value={prompt}
          maxLength={MAX_PROMPT}
          placeholder={placeholder}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={onKeyDown}
          aria-describedby="prompt-help"
        />
        <div className="prompt-foot">
          {!prompt && (
            <button type="button" className="tab-hint" onClick={() => setPrompt(placeholder)} aria-label="예시 문장 넣기 (Tab)">
              <kbd>tab</kbd> 예시 넣기
            </button>
          )}
          <span id="prompt-help" className="char-count" aria-live="polite">
            {prompt.length}/{MAX_PROMPT}
          </span>
          <button type="button" className="generate-btn" onClick={onGenerate} disabled={busy} data-guide="generate">
            <Icon name="sparkle" size={16} fill="currentColor" stroke={0} />
            {busy ? '만드는 중…' : '이미지 만들기'}
          </button>
        </div>
      </div>
      <Recommendations prompt={prompt} mode={mode} onPick={setPrompt} loggedIn={loggedIn} onNeedLogin={onNeedLogin} />
    </div>
  )
}
