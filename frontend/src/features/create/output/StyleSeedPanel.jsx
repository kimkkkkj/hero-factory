import Icon from '../../../components/Icon'
import { STYLES, randomSeed } from '../constants'

/**
 * 스타일·강도·시드. 원본 시안에 자리가 없어 생성하기 버튼 왼쪽 빈 공간에 한 줄로 둔다.
 */
export default function StyleSeedPanel({ style, setStyle, level, setLevel, seed, setSeed, seedLocked, setSeedLocked }) {
  return (
    <div className="gen-options" data-guide="styleseed">
      <label className="gen-opt">
        <span>스타일</span>
        <select className="dark-select" value={style} onChange={(e) => setStyle(e.target.value)}>
          {STYLES.map((s) => <option key={s.key || 'none'} value={s.key}>{s.label}</option>)}
        </select>
      </label>
      <label className="gen-opt" title="스타일 강도">
        <span>강도</span>
        <input type="range" min="0" max="100" step="5" value={level} onChange={(e) => setLevel(Number(e.target.value))} aria-valuetext={`${level}`} />
        <output>{level}</output>
      </label>
      <div className="gen-opt">
        <label htmlFor="seed-input">시드</label>
        <input
          id="seed-input"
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
        <button type="button" className="opt-icon" onClick={() => setSeed(randomSeed())} aria-label="랜덤 시드" title="랜덤 시드">
          <Icon name="dice" size={14} />
        </button>
        <button
          type="button"
          className={`opt-icon ${seedLocked ? 'on' : ''}`}
          aria-pressed={seedLocked}
          onClick={() => setSeedLocked(!seedLocked)}
          aria-label="시드 고정"
          title={seedLocked ? '고정한 시드로 만들어요' : '만들 때마다 새 시드를 써요'}
        >
          <Icon name={seedLocked ? 'lock' : 'unlock'} size={14} />
        </button>
      </div>
    </div>
  )
}
