import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../../components/Icon'
import NotificationBell from '../../components/NotificationBell'
import { useAuth } from '../../store/auth'
import { ACTIONS, STYLES, randomSeed } from './constants'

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
        <span className="in-opt-chip" style={{ background: cur.swatch }} aria-hidden />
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
                <span className="in-opt-chip" style={{ background: s.swatch }} aria-hidden />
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
  ink = '#ffffff',
}) {
  const user = useAuth((s) => s.user)
  const colors = [ink, ...PEN_COLORS]

  return (
    <aside className="in" aria-label="생성 설정">
      <div className="in-head">
        <strong className="in-title">설정</strong>
        <div className="in-head-act">{user && <NotificationBell />}</div>
      </div>

      <div className="in-scroll">
        {mode === 'SPRITE' && (
          <Group title="시트">
            <RangeRow label="가로" value={spriteGrid.cols} min={2} max={6} unit="칸" onChange={(v) => setSpriteGrid({ ...spriteGrid, cols: v })} />
            <RangeRow label="세로" value={spriteGrid.rows} min={1} max={6} unit="줄" onChange={(v) => setSpriteGrid({ ...spriteGrid, rows: v })} />
            <p className="in-hint">줄마다 걷기 · 달리기 · 점프 · 공격 · 대기 동작이 들어가요.</p>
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
            <div className="in-seed">
              <label className="in-field">
                <span className="in-field-label">시드</span>
                <input
                id="seed-input"
                className="in-input"
                type="number"
                min="0"
                inputMode="numeric"
                value={seed}
                placeholder="자동"
                onChange={(e) => {
                  setSeed(e.target.value === '' ? '' : Math.max(0, Number(e.target.value)))
                  setSeedLocked(true)
                }}
              />
              </label>
              <button type="button" className="in-icon" onClick={() => setSeed(randomSeed())} aria-label="랜덤 시드" title="랜덤 시드">
                <Icon name="dice" size={13} />
              </button>
              <button
                type="button"
                className={`in-icon ${seedLocked ? 'is-on' : ''}`}
                aria-pressed={seedLocked}
                onClick={() => setSeedLocked(!seedLocked)}
                aria-label="시드 고정"
                title={seedLocked ? '고정한 시드로 만들어요' : '만들 때마다 새 시드를 써요'}
              >
                <Icon name={seedLocked ? 'lock' : 'unlock'} size={13} />
              </button>
            </div>
          <p className="in-hint">{seedLocked ? '고정한 시드로 같은 결과를 다시 만들어요.' : '만들 때마다 새 시드를 써요.'}</p>
        </Group>

        <Group title="브러시" aside={<code className="in-hex">{color.toUpperCase()}</code>}>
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
      </div>

      <div className="in-foot">
        {user && (
          <Link to="/create/history" className="in-foot-link">
            <Icon name="folder" size={13} /> 내 작업함
          </Link>
        )}
      </div>
    </aside>
  )
}
