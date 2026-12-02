import { useEffect, useState } from 'react'
import { generationApi, saveBlob } from '../../../api'
import twitter from '../../../assets/legacy/twitter.png'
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
    <div id="loader" role="status" aria-live="polite">
      <div className="cube-folding" aria-hidden>
        <span className="leaf1" />
        <span className="leaf2" />
        <span className="leaf3" />
        <span className="leaf4" />
      </div>
      <p className="loader-text">AI가 {mode === 'ANIMATION' ? '프레임을' : '이미지를'} 만들고 있어요… {sec}초</p>
    </div>
  )
}

/** 원본 .right-section > .image-container.twingklebox + 마우스를 올리면 올라오는 .bottom-image-buttons. */
export default function OutputPanel({ phase, error, generation, onRetry, onShareChange, onUseAsBase }) {
  const done = phase === 'done' && generation?.status === 'SUCCEEDED'
  const { url, error: imgError } = useAuthImage(generation?.id, 'result', done)
  const [sharing, setSharing] = useState(false)
  const mode = generation?.mode
  const opts = generation?.options || {}
  const fileBase = generation ? `herofactory-${mode.toLowerCase()}-${generation.id}` : 'herofactory'
  const isAnim = done && url && mode === 'ANIMATION'

  const download = async () => {
    try {
      const res = await generationApi.image(generation.id, 'result')
      saveBlob(res.data, `${fileBase}.png`)
    } catch (e) {
      toast(e.message, 'error')
    }
  }

  const ensureShared = async () => {
    const g = generation.isPublic ? generation : await generationApi.share(generation.id, true)
    if (g !== generation) onShareChange(g)
    return g
  }

  const copyLink = async () => {
    setSharing(true)
    try {
      const g = await ensureShared()
      await navigator.clipboard?.writeText(shareUrl(g.shareToken))
      toast('공유 링크를 복사했어요. 로그인 없이 볼 수 있어요.', 'success')
    } catch (e) {
      toast(e.message || '링크를 복사하지 못했어요.', 'error')
    } finally {
      setSharing(false)
    }
  }

  const tweet = async () => {
    // 팝업 차단을 피하려고 창을 먼저 열고 주소를 나중에 넣는다
    const w = window.open('', '_blank')
    try {
      const g = await ensureShared()
      const u = `https://twitter.com/intent/tweet?text=${encodeURIComponent('HERO FACTORY로 만든 게임 리소스 ✦')}&url=${encodeURIComponent(shareUrl(g.shareToken))}`
      if (w) {
        w.opener = null
        w.location.href = u
      }
    } catch (e) {
      w?.close()
      toast(e.message, 'error')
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

  return (
    <div className={`image-container twingklebox ${isAnim ? 'has-anim' : ''}`} data-guide="output">
      {phase === 'idle' && <span className="image-empty">이미지를 생성하려면 &lsquo;생성하기&rsquo; 버튼을 눌러주세요.</span>}
      {phase === 'loading' && <Loader mode={mode} />}
      {phase === 'error' && (
        <div className="image-error" role="alert">
          <span>{error || '이미지를 만들지 못했어요.'}</span>
          <button type="button" className="button-38" onClick={onRetry}>다시 시도</button>
        </div>
      )}
      {done && imgError && (
        <div className="image-error" role="alert">
          <span>{imgError}</span>
        </div>
      )}
      {isAnim && <AnimationPreview src={url} cols={opts.cols || 4} rows={opts.rows || 2} frames={opts.frames} baseName={fileBase} />}
      {done && url && mode !== 'ANIMATION' && (
        <img id="generated-image" className={mode === 'SPRITE' ? 'checker' : ''} src={url} alt={`생성 결과: ${generation.prompt || '스케치 기반 이미지'}`} />
      )}

      {done && (
        <div className={`bottom-image-buttons ${isAnim ? 'static' : ''}`} data-guide="actions">
          <span>공유하기로 내가 만든 캐릭터를 자랑해보세요.</span>
          <div>
            <button type="button" id="download-button" onClick={download}>저장하기</button>
            <button type="button" className="share" onClick={copyLink} disabled={sharing} aria-label="공유 링크 복사" title="공유 링크 복사">
              <Icon name="link" size={18} />
            </button>
            <button type="button" className="share share-img" onClick={tweet} aria-label="X(트위터)에 공유" title="X(트위터)에 공유">
              <img src={twitter} alt="" />
            </button>
            {generation.isPublic && (
              <button type="button" className="text-btn" onClick={unshare}>공유 끄기</button>
            )}
            {mode === 'OBJECT' && (
              <button type="button" className="text-btn" onClick={onUseAsBase} title="이 결과를 기준 캐릭터로 애니메이션 만들기">
                <Icon name="film" size={14} /> 애니메이션으로
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
