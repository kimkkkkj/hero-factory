import { useEffect, useRef, useState } from 'react'
import { generationApi, saveBlob } from '../../../api'
import twitter from '../../../assets/legacy/twitter.png'
import { shareUrl } from '../../../utils/format'
import Icon from '../../../components/Icon'
import { toast } from '../../../store/ui'

/**
 * 결과가 다 만들어지면 위 도구 막대 끝에 붙는 버튼 두 개.
 * 내보내기: PNG 저장. 공유: 링크 복사 · X에 공유 · 공유 끄기 메뉴.
 */
export default function ResultActions({ generation, onShareChange }) {
  const [open, setOpen] = useState(false)
  const [sharing, setSharing] = useState(false)
  const ref = useRef(null)
  const fileBase = `herofactory-${generation.mode.toLowerCase()}-${generation.id}`

  useEffect(() => {
    if (!open) return undefined
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false)
    const key = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', key)
    }
  }, [open])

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
      setOpen(false)
    } catch (e) {
      toast(e.message || '링크를 복사하지 못했어요.', 'error')
    } finally {
      setSharing(false)
    }
  }

  const tweet = async () => {
    // 팝업 차단을 피하려고 창을 먼저 열고 주소를 나중에 넣는다
    const w = window.open('', '_blank')
    setOpen(false)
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
    setOpen(false)
    try {
      onShareChange(await generationApi.share(generation.id, false))
      toast('공유를 껐어요. 기존 링크는 더 이상 열리지 않아요.')
    } catch (e) {
      toast(e.message, 'error')
    }
  }

  return (
    <div className="tb-result" data-guide="actions">
      <button type="button" id="download-button" className="tb-pill" onClick={download} title={`PNG로 저장 · 시드 ${generation.seed}`}>
        <Icon name="download" size={16} /> 내보내기
      </button>
      <div className="tb-share" ref={ref}>
        <button type="button" className="tb-pill is-primary" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          <Icon name="link" size={16} /> 공유
        </button>
        {open && (
          <div className="tb-menu" role="menu">
            <button type="button" role="menuitem" onClick={copyLink} disabled={sharing}>
              <Icon name="link" size={15} /> 공유 링크 복사
            </button>
            <button type="button" role="menuitem" onClick={tweet}>
              <img src={twitter} alt="" /> X(트위터)에 공유
            </button>
            {generation.isPublic && (
              <button type="button" role="menuitem" className="is-danger" onClick={unshare}>
                <Icon name="close" size={15} /> 공유 끄기
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
