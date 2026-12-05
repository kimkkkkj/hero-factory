import { useId, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../../components/Icon'
import NotificationBell from '../../components/NotificationBell'
import { useAuth } from '../../store/auth'
import { ACTIONS, MODES, STYLES, randomSeed } from './constants'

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

/** 속성 줄: 왼쪽 이름, 가운데 막대, 오른쪽 숫자 칸(직접 입력 가능) */
function RangeRow({ label, value, min, max, step = 1, onChange, unit, disabled }) {
  const id = useId()
  const p = (value - min) / (max - min)
  const clamp = (v) => Math.min(max, Math.max(min, v))
  return (
    <div className={`in-prop ${disabled ? 'is-disabled' : ''}`}>
      <label htmlFor={id} className="in-prop-name">
        {label}
      </label>
      <input
        id={id}
        type="range"
        className="in-range"
        min={min}
        max={max}
        step={step}
        value={value}
        style={{ '--p': p }}
        onChange={(e) => onChange(Number(e.target.value))}
        disabled={disabled}
      />
      <span className="in-num">
        <input
          type="number"
          min={min}
          max={max}
          step={step}
          value={value}
          aria-label={`${label} 값`}
          onChange={(e) => e.target.value !== '' && onChange(clamp(Number(e.target.value)))}
          disabled={disabled}
        />
        {unit && <small>{unit}</small>}
      </span>
    </div>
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
 * 생성 화면 오른쪽 패널(속성 패널). 위 줄(모드 · 가이드 · 알림) 아래에 밑줄 탭 [스타일 | 브러시].
 * 스타일: 모드 옵션 · 그림체 목록 · 강도 · 시드. 브러시: 굵기 · 색. 그림 없이 글과 줄로만 짠다.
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
  onGuide,
  ink = '#ffffff',
  guideOpen,
}) {
  const user = useAuth((s) => s.user)
  const [tab, setTab] = useState('style')
  // 가이드가 열리면 그림체 · 시드 묶음이 보이도록 스타일 탭으로(렌더 중 조건부 갱신)
  if (guideOpen && tab !== 'style') setTab('style')
  const m = MODES.find((x) => x.key === mode)
  const colors = [ink, ...PEN_COLORS]

  return (
    <aside className="in" aria-label="생성 설정">
      <div className="in-head">
        <div className="in-head-txt">
          <strong>{m.label}</strong>
          <span>{m.desc}</span>
        </div>
        <div className="in-head-act">
          <button type="button" className="st-iconbtn" onClick={onGuide} aria-label="사용 가이드 보기" title="사용 가이드">
            <Icon name="info" size={15} />
          </button>
          {user && <NotificationBell />}
        </div>
      </div>

      <div className="in-tabs" role="tablist" aria-label="설정">
        {[
          ['style', '스타일'],
          ['brush', '브러시'],
        ].map(([k, label]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? 'is-on' : ''} onClick={() => setTab(k)}>
            {label}
          </button>
        ))}
      </div>

      <div className="in-scroll">
        {tab === 'style' ? (
          <>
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
                  <Segmented label="프레임 수" options={[{ value: 4, label: '4' }, { value: 8, label: '8' }]} value={anim.frames} onChange={(v) => setAnim({ ...anim, frames: v })} />
                </div>
              </Group>
            )}

            <Group title="그림체" guide="styleseed">
              {/* 그림체: 글 목록. 색 칩 · 이름 · (고른 것에) 설명과 체크 */}
              <div className="in-list" role="radiogroup" aria-label="그림체">
                {STYLES.map((s) => {
                  const on = style === s.key
                  return (
                    <button key={s.key || 'none'} type="button" role="radio" aria-checked={on} className={`in-opt ${on ? 'is-on' : ''}`} onClick={() => setStyle(s.key)}>
                      <span className="in-opt-chip" style={{ background: s.swatch }} aria-hidden />
                      <span className="in-opt-txt">
                        <b>{s.label}</b>
                        {on && <small>{s.desc}</small>}
                      </span>
                      {on && <Icon name="check" size={12} className="in-opt-check" />}
                    </button>
                  )
                })}
              </div>
            </Group>

            <Group title="생성">
              <RangeRow label="강도" value={level} min={0} max={100} step={5} onChange={setLevel} />
              <div className="in-prop">
                <label htmlFor="seed-input" className="in-prop-name">
                  시드
                </label>
                <div className="in-seed">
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
              </div>
              <p className="in-hint">{seedLocked ? '고정한 시드로 같은 결과를 다시 만들어요.' : '만들 때마다 새 시드를 써요.'}</p>
            </Group>
          </>
        ) : (
          <>
            <Group title="선">
              <RangeRow label="굵기" value={penSize} min={2} max={40} unit="px" onChange={setPenSize} disabled={brushDisabled} />
            </Group>
            <Group title="색" aside={<code className="in-hex">{color.toUpperCase()}</code>}>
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
          </>
        )}
      </div>

      <div className="in-foot">
        {user && (
          <Link to="/create/history" className="in-foot-link">
            <Icon name="folder" size={13} /> 내 작업함
          </Link>
        )}
        <span className="in-keys-row">
          <span>
            생성 <kbd>Ctrl</kbd>
            <kbd>Enter</kbd>
          </span>
          <span>
            되돌리기 <kbd>Ctrl</kbd>
            <kbd>Z</kbd>
          </span>
        </span>
      </div>
    </aside>
  )
}
