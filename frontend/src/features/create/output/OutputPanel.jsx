import { useEffect, useState } from 'react'
import useAuthImage from '../../../hooks/useAuthImage'
import Icon from '../../../components/Icon'
import AnimationPreview from './AnimationPreview'

/** 만드는 중: 가는 원이 돌고 아래에 걸린 시간(초) */
function Loader({ mode }) {
  const [sec, setSec] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setSec((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [])
  return (
    <div className="op-loader" role="status" aria-live="polite">
      <span className="op-spin" aria-hidden />
      <p>AI가 {mode === 'ANIMATION' ? '프레임을' : '이미지를'} 만들고 있어요</p>
      <span className="op-sec">{sec}초 · 보통 10~30초 걸려요</span>
    </div>
  )
}

/**
 * 결과 층: 스케치판 위를 덮어 결과를 가운데에 고정해 보여 준다(show 일 때만, 확대 · 옮기기 없음). 내보내기 · 공유는 위 도구 막대(ResultActions)에 있다.
 */
export default function OutputPanel({ phase, error, generation, show, onRetry }) {
  const done = phase === 'done' && generation?.status === 'SUCCEEDED'
  const { url, error: imgError } = useAuthImage(generation?.id, 'result', done)
  const mode = generation?.mode
  const opts = generation?.options || {}
  const fileBase = generation ? `herofactory-${mode.toLowerCase()}-${generation.id}` : 'herofactory'
  const isAnim = done && url && mode === 'ANIMATION'

  if (!show) return null
  return (
      <div className="st-result" aria-live="polite">
      {/* 결과는 배율 · 위치와 상관없이 보이는 가운데 칸에 맞춰 고정 */}
      <div className={`st-result-in ${isAnim ? 'has-anim' : ''}`}>
        {phase === 'loading' && <Loader mode={mode} />}
        {phase === 'error' && (
          <div className="op-error" role="alert">
            <Icon name="alert" size={24} />
            <p>{error || '이미지를 만들지 못했어요.'}</p>
            <button type="button" className="op-btn" onClick={onRetry}>
              다시 시도
            </button>
          </div>
        )}
        {done && imgError && (
          <div className="op-error" role="alert">
            <p>{imgError}</p>
          </div>
        )}
        {isAnim && <AnimationPreview src={url} cols={opts.cols || 4} rows={opts.rows || 2} frames={opts.frames} baseName={fileBase} />}
        {done && url && mode !== 'ANIMATION' && (
          <img id="generated-image" className={`op-img ${mode === 'SPRITE' ? 'checker' : ''}`} src={url} alt={`생성 결과: ${generation.prompt || '스케치 기반 이미지'}`} />
        )}
      </div>
    </div>
  )
}
