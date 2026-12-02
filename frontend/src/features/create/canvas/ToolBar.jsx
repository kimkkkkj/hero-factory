import { useRef } from 'react'
import Icon from '../../../components/Icon'

const COLORS = ['#111111', '#0066ff', '#f55758', '#20c997', '#ffc83d', '#7873f5']

/** 원본 Tool Area(연필·지우개·되돌리기·다음으로·모두 지우기) + 굵기·색·이미지 업로드. */
export default function ToolBar({ tool, setTool, size, setSize, color, setColor, canUndo, canRedo, onUndo, onRedo, onClear, onUpload, disabled }) {
  const fileRef = useRef(null)
  return (
    <div className="toolbar" role="toolbar" aria-label="작업도구" data-guide="tools">
      <div className="tool-group">
        <button type="button" className="tool-btn" aria-label="펜" aria-pressed={tool === 'pen'} onClick={() => setTool('pen')} disabled={disabled}>
          <Icon name="pencil" />
        </button>
        <button type="button" className="tool-btn" aria-label="지우개" aria-pressed={tool === 'eraser'} onClick={() => setTool('eraser')} disabled={disabled}>
          <Icon name="eraser" />
        </button>
        <span className="tool-sep" aria-hidden />
        <button type="button" className="tool-btn" aria-label="실행취소 (Ctrl+Z)" onClick={onUndo} disabled={disabled || !canUndo}>
          <Icon name="undo" />
        </button>
        <button type="button" className="tool-btn" aria-label="다시실행 (Ctrl+Y)" onClick={onRedo} disabled={disabled || !canRedo}>
          <Icon name="redo" />
        </button>
        <button type="button" className="tool-btn" aria-label="전체 지우기" onClick={onClear} disabled={disabled}>
          <Icon name="trash" />
        </button>
        <button type="button" className="tool-btn" aria-label="이미지 업로드로 스케치 대신하기" onClick={() => fileRef.current?.click()} disabled={disabled}>
          <Icon name="upload" />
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
      </div>
      <div className="tool-group tool-props">
        <label className="tool-size">
          <span className="sr-only">펜 굵기</span>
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
          <label className="swatch swatch-custom" aria-label="다른 색 고르기">
            <input type="color" value={color} onChange={(e) => setColor(e.target.value)} disabled={disabled} />
          </label>
        </div>
      </div>
    </div>
  )
}
