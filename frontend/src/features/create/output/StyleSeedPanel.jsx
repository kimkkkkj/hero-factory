import { useRef, useState } from 'react'
import Icon from '../../../components/Icon'
import { STYLES, randomSeed } from '../constants'

const TABS = [
  { key: 'style', label: 'Style', ko: '스타일' },
  { key: 'seed', label: 'Seed', ko: '시드' },
]

/** 결과 아래 탭 두 개: Style(프리셋 + 강도 0~100) / Seed(숫자 입력, 랜덤, 고정). */
export default function StyleSeedPanel({ style, setStyle, level, setLevel, seed, setSeed, seedLocked, setSeedLocked }) {
  const [tab, setTab] = useState('style')
  const refs = useRef([])
  const onKey = (e, i) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    const next = (i + (e.key === 'ArrowRight' ? 1 : -1) + TABS.length) % TABS.length
    setTab(TABS[next].key)
    refs.current[next]?.focus()
  }
  return (
    <section className="styleseed" data-guide="styleseed">
      <div className="ss-tabs" role="tablist" aria-label="스타일과 시드">
        {TABS.map((t, i) => (
          <button
            key={t.key}
            ref={(el) => (refs.current[i] = el)}
            type="button"
            role="tab"
            id={`ss-${t.key}`}
            aria-selected={tab === t.key}
            aria-controls={`ss-panel-${t.key}`}
            tabIndex={tab === t.key ? 0 : -1}
            className="ss-tab"
            onClick={() => setTab(t.key)}
            onKeyDown={(e) => onKey(e, i)}
          >
            {t.label} <span>{t.ko}</span>
          </button>
        ))}
      </div>

      {tab === 'style' ? (
        <div id="ss-panel-style" role="tabpanel" aria-labelledby="ss-style" className="ss-panel">
          <div className="style-presets" role="radiogroup" aria-label="스타일 프리셋">
            {STYLES.map((s) => (
              <button key={s.key || 'none'} type="button" role="radio" aria-checked={style === s.key} className="style-chip" onClick={() => setStyle(s.key)}>
                <span className="style-swatch" style={{ background: s.swatch }} aria-hidden />
                {s.label}
              </button>
            ))}
          </div>
          <div className="level-row">
            <Icon name="minus" size={16} title="약하게" />
            <input type="range" min="0" max="100" step="5" value={level} onChange={(e) => setLevel(Number(e.target.value))} aria-label="스타일 강도" aria-valuetext={`${level}`} />
            <Icon name="sparkle" size={16} title="강하게" />
            <output className="level-value">{level}</output>
          </div>
        </div>
      ) : (
        <div id="ss-panel-seed" role="tabpanel" aria-labelledby="ss-seed" className="ss-panel">
          <div className="seed-row">
            <label className="seed-input">
              <span className="sr-only">시드 번호</span>
              <input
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
            <button type="button" className="btn btn-sm btn-ghost-dark" onClick={() => setSeed(randomSeed())} aria-label="랜덤 시드">
              <Icon name="dice" size={14} /> 랜덤
            </button>
            <button type="button" className={`btn btn-sm ${seedLocked ? 'btn-primary' : 'btn-ghost-dark'}`} aria-pressed={seedLocked} onClick={() => setSeedLocked(!seedLocked)}>
              <Icon name={seedLocked ? 'lock' : 'unlock'} size={14} /> 고정
            </button>
          </div>
          <p className="ss-hint">{seedLocked ? '고정한 시드로 만들어요. 같은 설정이면 같은 결과가 나와요.' : '만들 때마다 새 시드를 써요. 결과의 시드가 여기에 표시돼요.'}</p>
        </div>
      )}
    </section>
  )
}
