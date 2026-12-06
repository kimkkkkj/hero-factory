import { useRef } from 'react'
import LineIcon from '../LineIcon'

export const ZOOM_MIN = 0.25
export const ZOOM_MAX = 3

/** 도구 막대 버튼. 마우스를 올리면 아래에 이름 · 단축키 말풍선(data-tip)이 뜬다 */
function Btn({ icon, label, tip, size = 20, className = '', ...rest }) {
  return (
    <button type="button" className={`tb-btn ${className}`} aria-label={label} data-tip={tip || label} {...rest}>
      <LineIcon name={icon} size={size} />
    </button>
  )
}

/** 배율 막대: 화면 맞춤 · − 100% +. 스케치판 오른쪽 위 모서리에 떠 있다(스케치를 볼 때만) */
export function ZoomControl({ zoom, onZoom, onFit }) {
  return (
    <div className="tb tb-mini" role="group" aria-label="화면 배율">
      <Btn icon="fit" label="화면 맞춤" tip="그린 것 전체 보기 · Shift 1" size={18} className="is-sm" onClick={onFit} />
      <Btn icon="minus" label="축소" tip="축소 · Ctrl −  /  Ctrl + 휠" size={18} className="is-sm" onClick={() => onZoom(zoom / 1.25)} disabled={zoom <= ZOOM_MIN} />
      <button type="button" className="tb-zoom-val" onClick={() => onZoom(1)} data-tip="100%로 · Ctrl 0" aria-label={`배율 ${Math.round(zoom * 100)}%, 누르면 100%`}>
        {Math.round(zoom * 100)}%
      </button>
      <Btn icon="plus" label="확대" tip="확대 · Ctrl =  /  Ctrl + 휠" size={18} className="is-sm" onClick={() => onZoom(zoom * 1.25)} disabled={zoom >= ZOOM_MAX} />
    </div>
  )
}

/**
 * 화면 위쪽 가운데에 떠 있는 그리기 도구 막대.
 * 연필 · 지우개 · 손 | 되돌리기 · 다시 실행 | 모두 지우기 · 이미지 올리기.
 * 배율은 스케치판 오른쪽 위(ZoomControl), 내보내기 · 공유는 결과를 볼 때 같은 자리에 뜬다. 굵기·색은 오른쪽 브러시 탭에 있다.
 */
// locked: 기준 캐릭터로 만들 때처럼 스케치판을 아예 안 쓰면, 어떤 도구도 골라진 것처럼 보이지 않게 한다
export default function ToolBar({ tool, setTool, canUndo, canRedo, onUndo, onRedo, onClear, onUpload, disabled, locked }) {
  const fileRef = useRef(null)
  return (
    <div className="tb" role="toolbar" aria-label="작업도구">
      <div className="tb-tools">
        <Btn icon="pencil" label="연필" tip="연필 · B" aria-pressed={!locked && tool === 'pen'} onClick={() => setTool('pen')} disabled={disabled} />
        <Btn icon="eraser" label="지우개" tip="지우개 · E" aria-pressed={!locked && tool === 'eraser'} onClick={() => setTool('eraser')} disabled={disabled} />
        <Btn icon="hand" label="손 도구" tip="손 도구 · H  (Space를 누른 채 끌어도 돼요)" aria-pressed={!locked && tool === 'hand'} onClick={() => setTool('hand')} disabled={locked} />
        <span className="tb-sep" aria-hidden />
        <Btn icon="undo" label="되돌리기" tip="되돌리기 · Ctrl Z" onClick={onUndo} disabled={disabled || !canUndo} />
        <Btn icon="redo" label="다시 실행" tip="다시 실행 · Ctrl Y" onClick={onRedo} disabled={disabled || !canRedo} />
        <span className="tb-sep" aria-hidden />
        <Btn icon="trash" label="모두 지우기" onClick={onClear} disabled={disabled} />
        <Btn icon="upload" label="이미지 올리기" tip="이미지 올리기 · 스케치 대신 써요" onClick={() => fileRef.current?.click()} disabled={disabled} />
      </div>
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
  )
}
