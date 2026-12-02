import { useRef } from 'react'
import Icon from '../../../components/Icon'
import LegacyIcon from '../LegacyIcon'

/** 원본 캔버스가 어두운 바탕에 흰 펜이었으므로 흰색이 기본. */
const COLORS = ['#ffffff', '#0066ff', '#f55758', '#20c997', '#ffc83d', '#7873f5']

/** 원본 .toolbar: 연필·지우개·되돌리기·다음으로·모두 지우기(원본 PNG 아이콘) + 이미지 업로드·굵기·색. */
export default function ToolBar({ tool, setTool, size, setSize, color, setColor, canUndo, canRedo, onUndo, onRedo, onClear, onUpload, disabled }) {
  const fileRef = useRef(null)
  return (
    <div className="toolbar" role="toolbar" aria-label="작업도구" data-guide="tools">
      <button type="button" className="tool-button" aria-label="연필" aria-pressed={tool === 'pen'} onClick={() => setTool('pen')} disabled={disabled}>
        <LegacyIcon name="pencil" size={21} className="tool-icon" />
      </button>
      <button type="button" className="tool-button" aria-label="지우개" aria-pressed={tool === 'eraser'} onClick={() => setTool('eraser')} disabled={disabled}>
        <LegacyIcon name="eraser" size={21} className="tool-icon" />
      </button>
      <button type="button" className="tool-button" aria-label="되돌리기 (Ctrl+Z)" onClick={onUndo} disabled={disabled || !canUndo}>
        <LegacyIcon name="undo" size={21} className="tool-icon" />
      </button>
      <button type="button" className="tool-button" aria-label="다음으로 (Ctrl+Y)" onClick={onRedo} disabled={disabled || !canRedo}>
        <LegacyIcon name="redo" size={21} className="tool-icon" />
      </button>
      <button type="button" className="tool-button" aria-label="모두 지우기" onClick={onClear} disabled={disabled}>
        <LegacyIcon name="clear" size={21} className="tool-icon" />
      </button>
      <button type="button" className="tool-button" aria-label="이미지를 올려 스케치 대신하기" title="이미지 올리기" onClick={() => fileRef.current?.click()} disabled={disabled}>
        <Icon name="upload" size={21} className="tool-icon" />
      </button>
      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0]
          e.target.value = ''
          if (f) onUpload(f)
        }}
      />

      <span className="tool-sep" aria-hidden />

      <label className="tool-size" title="펜 굵기">
        <span className="size-dot" style={{ width: Math.max(4, size / 2), height: Math.max(4, size / 2) }} aria-hidden />
        <input type="range" min="2" max="40" value={size} onChange={(e) => setSize(Number(e.target.value))} disabled={disabled} aria-label="펜 굵기" />
      </label>
      <div className="swatches" role="radiogroup" aria-label="펜 색상">
        {COLORS.map((c) => (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={color === c}
            aria-label={`색상 ${c}`}
            className="swatch"
            style={{ background: c }}
            onClick={() => {
              setColor(c)
              setTool('pen')
            }}
            disabled={disabled}
          />
        ))}
        <label className="swatch swatch-custom" title="다른 색 고르기">
          <input type="color" value={color} onChange={(e) => setColor(e.target.value)} disabled={disabled} aria-label="다른 색 고르기" />
        </label>
      </div>
    </div>
  )
}
