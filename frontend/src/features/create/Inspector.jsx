import { useEffect, useId, useRef, useState } from 'react'
import Icon from '../../components/Icon'
import { ACTIONS, STYLES } from './constants'

/** 펜 색. 첫 칸은 테마의 기본 잉크(다크: 흰색, 라이트: 검은색) */
const PEN_COLORS = ['#0066ff', '#f55758', '#20c997', '#ffc83d', '#7873f5']

/** 묶음: 작은 제목 + 내용. 묶음끼리는 가는 선으로 나뉜다 */
function Group({ title, children, guide, aside }) {
  return (
    <section className="in-group" data-guide={guide}>
      <div className="in-group-head">
        <h3>{title}</h3>
        {aside}
      </div>
      {children}
    </section>
  )
}

/**
 * 채워지는 바: 칸 전체가 막대. 이름은 안쪽 왼쪽, 값은 안쪽 오른쪽에 쓰고 값만큼 칸이 채워진다.
 * 칸 아무 데나 누르거나 끌면 값이 바뀐다(속은 보이지 않는 range 입력이라 키보드 ← → 도 그대로 된다).
 */
function RangeRow({ label, value, min, max, step = 1, onChange, unit, disabled }) {
  const p = (value - min) / (max - min)
  return (
    <label className={`in-bar ${disabled ? 'is-disabled' : ''}`} style={{ '--p': p }}>
      <span className="in-bar-fill" aria-hidden />
      <span className="in-bar-label">{label}</span>
      <span className="in-bar-val">
        {value}
        {unit && <small>{unit}</small>}
      </span>
      <input type="range" className="in-bar-input" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} disabled={disabled} aria-label={label} />
    </label>
  )
}

/** 글자로 된 작은 단추 묶음 */
function Segmented({ label, options, value, onChange }) {
  return (
    <div className="in-seg" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value} className={value === o.value ? 'is-on' : ''} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

/**
 * 그림체마다 성격을 한눈에 보여 주는 작은 선 그림(색 대신 모양으로).
 * 기본: 동그라미 · 픽셀아트: 계단진 동그라미 · 카툰: 굵은 외곽선과 하이라이트 · 다크 판타지: 초승달
 * 치비: 큰 머리 작은 몸 · 수채화: 물방울 · 셀 셰이딩: 반만 칠한 동그라미
 */
const STYLE_ICON = {
  '': <circle cx="12" cy="12" r="7" />,
  pixel: <path d="M9 4.5h6v2h2v2h2v7h-2v2h-2v2H9v-2H7v-2H5v-7h2v-2h2z" strokeLinejoin="miter" strokeLinecap="square" />,
  cartoon: (
    <>
      <circle cx="12" cy="12" r="7" strokeWidth="2.8" />
      <path d="M9.2 10.2a3.2 3.2 0 0 1 2.4-2.1" />
    </>
  ),
  dark_fantasy: <path d="M15.5 4.6a7.6 7.6 0 1 0 4 11.9 6.2 6.2 0 0 1-4-11.9z" />,
  chibi: (
    <>
      <circle cx="12" cy="9" r="5.2" />
      <path d="M8.8 20.2c0-2.2 1.4-3.7 3.2-3.7s3.2 1.5 3.2 3.7" />
    </>
  ),
  watercolor: <path d="M12 4c2.8 3.5 5.4 6.5 5.4 9.8a5.4 5.4 0 0 1-10.8 0C6.6 10.5 9.2 7.5 12 4z" />,
  cel_shading: (
    <>
      <circle cx="12" cy="12" r="7" />
      <path d="M12 5a7 7 0 0 1 0 14z" fill="currentColor" stroke="none" />
    </>
  ),
}

function StyleIcon({ k }) {
  return (
    <svg className="in-style-ic" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {STYLE_ICON[k] ?? STYLE_ICON['']}
    </svg>
  )
}

/**
 * 그림체 고르기: 한 줄짜리 단추(색 칩 · 이름 · ▾). 누르면 바로 아래로 목록이 펼쳐진다.
 * 목록에서는 이름 옆에 짧은 설명까지 보인다. 바깥을 누르거나 Esc 로 닫힌다. 위아래 화살표로 옮겨 다닐 수 있다.
 */
function StyleSelect({ value, onChange }) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const wrap = useRef(null)
  const btn = useRef(null)
  const listId = useId()
  const cur = STYLES.find((s) => s.key === value) || STYLES[0]

  useEffect(() => {
    if (!open) return undefined
    const onDown = (e) => !wrap.current?.contains(e.target) && setOpen(false)
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [open])

  const show = () => {
    setActive(
      Math.max(
        0,
        STYLES.findIndex((s) => s.key === value),
      ),
    )
    setOpen(true)
  }
  const pick = (k) => {
    onChange(k)
    setOpen(false)
    btn.current?.focus()
  }
  const onKey = (e) => {
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        show()
      }
      return
    }
    if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      setOpen(false)
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((i) => (i + 1) % STYLES.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => (i - 1 + STYLES.length) % STYLES.length)
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      pick(STYLES[active].key)
    }
  }

  return (
    <div className="in-select" ref={wrap}>
      <button
        ref={btn}
        type="button"
        id="style-select"
        className={`in-select-btn ${open ? 'is-open' : ''}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKey}
      >
        <span className="in-field-label">그림체</span>
        <span className="in-select-label">{cur.label}</span>
        <StyleIcon k={cur.key} />
        <svg className="in-select-caret" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M7 10l5 5 5-5" />
        </svg>
      </button>
      {open && (
        <ul className="in-menu" role="listbox" id={listId} aria-label="그림체">
          {STYLES.map((s, i) => {
            const on = s.key === value
            return (
              <li
                key={s.key || 'none'}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={on}
                className={`in-menu-opt ${on ? 'is-on' : ''} ${i === active ? 'is-active' : ''}`}
                onPointerEnter={() => setActive(i)}
                onClick={() => pick(s.key)}
              >
                <StyleIcon k={s.key} />
                <span className="in-menu-txt">
                  <b>{s.label}</b>
                  <small>{s.desc}</small>
                </span>
                {on && (
                  <svg
                    className="in-menu-check"
                    viewBox="0 0 24 24"
                    width="14"
                    height="14"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden
                  >
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  </svg>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

/**
 * 생성 화면 오른쪽 패널(속성 패널). 탭 없이 한 장: 위 줄(모드 · 가이드 · 알림) 아래로
 * [모드 옵션] · 생성(그림체 · 강도 · 시드) · 브러시(굵기 · 색) 를 차례로 둔다. 그림 없이 글과 줄로만 짠다.
 */
export default function Inspector({
  mode,
  spriteGrid,
  setSpriteGrid,
  anim,
  setAnim,
  style,
  setStyle,
  level,
  setLevel,
  seed,
  setSeed,
  seedLocked,
  setSeedLocked,
  penSize,
  setPenSize,
  color,
  setColor,
  setTool,
  brushDisabled,
  showBrush = true,
  ink = '#ffffff',
}) {
  const colors = [ink, ...PEN_COLORS]

  return (
    <aside className="in" aria-label="생성 설정">
      <div className="in-scroll">
        {mode === 'SPRITE' && (
          <Group title="시트">
            {/* 2~6 중 하나 고르는 값이라 막대 대신 숫자 칸 */}
            <div className="in-prop">
              <span className="in-prop-name">가로</span>
              <Segmented
                label="가로 칸 수"
                options={[
                  { value: 2, label: '2' },
                  { value: 3, label: '3' },
                  { value: 4, label: '4' },
                  { value: 5, label: '5' },
                  { value: 6, label: '6' },
                ]}
                value={spriteGrid.cols}
                onChange={(v) => setSpriteGrid({ ...spriteGrid, cols: v })}
              />
            </div>
            <div className="in-prop">
              <span className="in-prop-name">세로</span>
              <Segmented
                label="세로 줄 수"
                options={[
                  { value: 1, label: '1' },
                  { value: 2, label: '2' },
                  { value: 3, label: '3' },
                  { value: 4, label: '4' },
                  { value: 5, label: '5' },
                  { value: 6, label: '6' },
                ]}
                value={spriteGrid.rows}
                onChange={(v) => setSpriteGrid({ ...spriteGrid, rows: v })}
              />
            </div>
          </Group>
        )}

        {mode === 'ANIMATION' && (
          <Group title="동작">
            <Segmented label="동작" options={ACTIONS.map((a) => ({ value: a.key, label: a.label }))} value={anim.action} onChange={(v) => setAnim({ ...anim, action: v })} />
            <div className="in-prop">
              <span className="in-prop-name">프레임</span>
              <Segmented
                label="프레임 수"
                options={[
                  { value: 4, label: '4' },
                  { value: 8, label: '8' },
                ]}
                value={anim.frames}
                onChange={(v) => setAnim({ ...anim, frames: v })}
              />
            </div>
          </Group>
        )}

        <Group title="생성" guide="styleseed">
          <StyleSelect value={style} onChange={setStyle} />
          <RangeRow label="강도" value={level} min={0} max={100} step={5} onChange={setLevel} />
          {/* 시드: 한 칸 안에 이름 · 값 · 자물쇠(잠그면 같은 결과를 다시 만든다). 비워 두면 매번 새로 */}
          <div className="in-field" onClick={(e) => e.target === e.currentTarget && e.currentTarget.querySelector('input')?.focus()}>
            <span className="in-field-label">시드</span>
            <input
              id="seed-input"
              className="in-input"
              type="number"
              min="0"
              inputMode="numeric"
              value={seed}
              placeholder="자동"
              aria-label="시드"
              onChange={(e) => {
                setSeed(e.target.value === '' ? '' : Math.max(0, Number(e.target.value)))
                setSeedLocked(true)
              }}
            />
            <button
              type="button"
              className={`in-lock ${seedLocked ? 'is-on' : ''}`}
              aria-pressed={seedLocked}
              onClick={() => setSeedLocked(!seedLocked)}
              aria-label="시드 고정"
              title={seedLocked ? '고정한 시드로 만들어요' : '만들 때마다 새 시드를 써요'}
            >
              <Icon name={seedLocked ? 'lock' : 'unlock'} size={13} />
            </button>
          </div>
        </Group>

        {/* 결과를 볼 때는 그릴 수 없으니 브러시를 숨긴다 */}
        {showBrush && (
          <Group title="브러시">
            <RangeRow label="굵기" value={penSize} min={2} max={40} unit="px" onChange={setPenSize} disabled={brushDisabled} />
            <div className="in-swatches" role="radiogroup" aria-label="펜 색상">
              {colors.map((c) => (
                <button
                  key={c}
                  type="button"
                  role="radio"
                  aria-checked={color === c}
                  aria-label={`색상 ${c}`}
                  className="in-swatch"
                  style={{ background: c }}
                  onClick={() => {
                    setColor(c)
                    setTool('pen')
                  }}
                  disabled={brushDisabled}
                />
              ))}
              <label className="in-swatch is-custom" title="다른 색 고르기">
                <input type="color" value={color} onChange={(e) => setColor(e.target.value)} disabled={brushDisabled} aria-label="다른 색 고르기" />
              </label>
            </div>
          </Group>
        )}
      </div>
    </aside>
  )
}
