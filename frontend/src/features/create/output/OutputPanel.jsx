import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { generationApi, saveBlob } from '../../../api'
import useAuthImage from '../../../hooks/useAuthImage'
import { shareUrl } from '../../../utils/format'
import Icon from '../../../components/Icon'
import { toast } from '../../../store/ui'
import AnimationPreview from './AnimationPreview'

/** 원본 cube-folding 로딩 애니메이션. */
function Loader({ mode }) {
  const [sec, setSec] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setSec((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [])
  return (
    <div className="output-loading" role="status" aria-live="polite">
      <div className="cube-folding" aria-hidden>
        <span className="leaf1" />
        <span className="leaf2" />
        <span className="leaf3" />
        <span className="leaf4" />
      </div>
      <p>AI가 {mode === 'ANIMATION' ? '프레임을' : '리소스를'} 만들고 있어요…</p>
      <span className="output-elapsed">{sec}초 경과 · 완료되면 알림으로도 알려 드려요</span>
    </div>
  )
}

export default function OutputPanel({ phase, error, generation, onRetry, onShareChange, onUseAsBase }) {
  const done = phase === 'done' && generation?.status === 'SUCCEEDED'
  const { url, error: imgError } = useAuthImage(generation?.id, 'result', done)
  const [sharing, setSharing] = useState(false)
  const mode = generation?.mode
  const opts = generation?.options || {}
  const fileBase = generation ? `herofactory-${mode.toLowerCase()}-${generation.id}` : 'herofactory'

  const download = async () => {
    try {
      const res = await generationApi.image(generation.id, 'result')
      saveBlob(res.data, `${fileBase}.png`)
    } catch (e) {
      toast(e.message, 'error')
    }
  }

  const share = async () => {
    setSharing(true)
    try {
      const g = generation.isPublic ? generation : await generationApi.share(generation.id, true)
      onShareChange(g)
      await navigator.clipboard?.writeText(shareUrl(g.shareToken))
      toast('공유 링크를 복사했어요. 로그인 없이 볼 수 있어요.', 'success')
    } catch (e) {
      toast(e.message || '링크를 복사하지 못했어요.', 'error')
    } finally {
      setSharing(false)
    }
  }

  const unshare = async () => {
    try {
      onShareChange(await generationApi.share(generation.id, false))
      toast('공유를 껐어요. 기존 링크는 더 이상 열리지 않아요.')
    } catch (e) {
      toast(e.message, 'error')
    }
  }

  const tweet = () => {
    if (!generation?.shareToken) return
    const u = `https://twitter.com/intent/tweet?text=${encodeURIComponent('HERO FACTORY로 만든 게임 리소스 ✦')}&url=${encodeURIComponent(shareUrl(generation.shareToken))}`
    window.open(u, '_blank', 'noopener,noreferrer')
  }

  return (
    <div className="output-area" data-guide="output">
      <div className={`output-card ${phase === 'loading' ? 'is-loading' : ''}`}>
        {phase === 'idle' && (
          <div className="output-empty">
            <Icon name="image" size={40} stroke={1.2} />
            <p>이미지를 생성하려면 &lsquo;✦ 이미지 만들기&rsquo; 버튼을 눌러주세요.</p>
          </div>
        )}
        {phase === 'loading' && <Loader mode={mode} />}
        {phase === 'error' && (
          <div className="output-empty output-error" role="alert">
            <Icon name="alert" size={40} stroke={1.4} />
            <p>{error || '이미지를 만들지 못했어요.'}</p>
            <button type="button" className="btn btn-sm btn-ghost-dark" onClick={onRetry}>
              다시 시도
            </button>
          </div>
        )}
        {done && imgError && (
          <div className="output-empty output-error" role="alert">
            <p>{imgError}</p>
          </div>
        )}
        {done && url && mode === 'ANIMATION' && (
          <AnimationPreview src={url} cols={opts.cols || 4} rows={opts.rows || 2} frames={opts.frames} baseName={fileBase} />
        )}
        {done && url && mode !== 'ANIMATION' && (
          <figure className={`output-figure ${mode === 'SPRITE' ? 'checker' : ''}`}>
            <img src={url} alt={`생성 결과: ${generation.prompt || '스케치 기반 이미지'}`} />
            {mode === 'SPRITE' && <figcaption>{opts.cols}×{opts.rows} 스프라이트 시트</figcaption>}
          </figure>
        )}
      </div>

      <div className={`output-actions ${done ? '' : 'disabled'}`} data-guide="actions">
        <span className="output-tip">공유하기로 내가 만든 캐릭터를 자랑해보세요.</span>
        <div className="output-buttons">
          <button type="button" className="btn btn-sm btn-primary" onClick={download} disabled={!done}>
            <Icon name="download" size={14} /> 저장하기
          </button>
          <button type="button" className="btn btn-sm btn-ghost-dark" onClick={share} disabled={!done || sharing}>
            <Icon name="link" size={14} /> {generation?.isPublic ? '링크 복사' : '공유 링크'}
          </button>
          {done && generation.isPublic && (
            <>
              <button type="button" className="icon-btn x-share" onClick={tweet} aria-label="X(트위터)에 공유">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                  <path d="M17.8 3h3.1l-6.8 7.8 8 10.2h-6.3l-4.9-6.4L5.3 21H2.2l7.3-8.3L1.8 3h6.4l4.4 5.8L17.8 3zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5z" />
                </svg>
              </button>
              <button type="button" className="btn btn-sm btn-ghost-dark" onClick={unshare}>
                공유 끄기
              </button>
            </>
          )}
          {done && mode === 'OBJECT' && (
            <button type="button" className="btn btn-sm btn-ghost-dark" onClick={onUseAsBase} title="이 결과를 기준 캐릭터로 애니메이션 만들기">
              <Icon name="film" size={14} /> 애니메이션으로
            </button>
          )}
          {done && (
            <Link className="btn btn-sm btn-ghost-dark" to={`/store/sell?generationId=${generation.id}`}>
              <Icon name="store" size={14} /> 상점에 등록
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}
