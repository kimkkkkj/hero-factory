import { useEffect, useRef, useState } from 'react'
import Icon from '../../../components/Icon'
import { saveBlob } from '../../../api'
import { toast } from '../../../store/ui'

/** 프레임 시트를 cols×rows로 잘라 재생(FPS 조절)하고 GIF / PNG 시퀀스(zip)로 내려받는다. */
export default function AnimationPreview({ src, cols = 4, rows = 2, frames, baseName = 'herofactory-animation' }) {
  const canvasRef = useRef(null)
  const framesRef = useRef([])
  const [ready, setReady] = useState(false)
  const [playing, setPlaying] = useState(true)
  const [fps, setFps] = useState(8)
  const [index, setIndex] = useState(0)
  const [busy, setBusy] = useState('')
  const total = Math.min(frames || cols * rows, cols * rows)

  useEffect(() => {
    if (!src) return undefined
    let alive = true
    const img = new Image()
    img.onload = () => {
      if (!alive) return
      const fw = Math.floor(img.width / cols)
      const fh = Math.floor(img.height / rows)
      const list = []
      for (let i = 0; i < total; i++) {
        const c = document.createElement('canvas')
        c.width = fw
        c.height = fh
        c.getContext('2d').drawImage(img, (i % cols) * fw, Math.floor(i / cols) * fh, fw, fh, 0, 0, fw, fh)
        list.push(c)
      }
      framesRef.current = list
      const view = canvasRef.current
      if (view) {
        view.width = fw
        view.height = fh
      }
      setIndex(0)
      setReady(true)
    }
    img.src = src
    return () => {
      alive = false
    }
  }, [src, cols, rows, total])

  useEffect(() => {
    if (!ready || !playing) return undefined
    const t = setInterval(() => setIndex((i) => (i + 1) % framesRef.current.length), 1000 / fps)
    return () => clearInterval(t)
  }, [ready, playing, fps])

  useEffect(() => {
    const view = canvasRef.current
    const frame = framesRef.current[index]
    if (!view || !frame) return
    const ctx = view.getContext('2d')
    ctx.clearRect(0, 0, view.width, view.height)
    ctx.drawImage(frame, 0, 0)
  }, [index, ready])

  const downloadGif = async () => {
    setBusy('gif')
    try {
      const { GIFEncoder, quantize, applyPalette } = await import('gifenc')
      const gif = GIFEncoder()
      const delay = Math.round(1000 / fps)
      for (const f of framesRef.current) {
        const c = document.createElement('canvas')
        c.width = f.width
        c.height = f.height
        const ctx = c.getContext('2d')
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, c.width, c.height)
        ctx.drawImage(f, 0, 0)
        const { data } = ctx.getImageData(0, 0, c.width, c.height)
        const palette = quantize(data, 256)
        gif.writeFrame(applyPalette(data, palette), c.width, c.height, { palette, delay, repeat: 0 })
      }
      gif.finish()
      saveBlob(new Blob([gif.bytes()], { type: 'image/gif' }), `${baseName}.gif`)
    } catch {
      toast('GIF를 만들지 못했어요.', 'error')
    } finally {
      setBusy('')
    }
  }

  const downloadZip = async () => {
    setBusy('zip')
    try {
      const { default: JSZip } = await import('jszip')
      const zip = new JSZip()
      const blobs = await Promise.all(framesRef.current.map((f) => new Promise((r) => f.toBlob(r, 'image/png'))))
      blobs.forEach((b, i) => zip.file(`frame_${String(i + 1).padStart(2, '0')}.png`, b))
      saveBlob(await zip.generateAsync({ type: 'blob' }), `${baseName}-frames.zip`)
    } catch {
      toast('zip을 만들지 못했어요.', 'error')
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="anim-preview">
      <div className="anim-stage checker">
        <canvas ref={canvasRef} aria-label={`애니메이션 미리보기, ${index + 1}/${total} 프레임`} role="img" />
      </div>
      <div className="anim-controls">
        <button type="button" className="icon-btn" onClick={() => setPlaying((p) => !p)} aria-label={playing ? '일시정지' : '재생'} disabled={!ready}>
          <Icon name={playing ? 'pause' : 'play'} size={18} />
        </button>
        <span className="anim-frame">
          {index + 1}/{total}
        </span>
        <label className="anim-fps">
          <span>FPS {fps}</span>
          <input type="range" min="1" max="24" value={fps} onChange={(e) => setFps(Number(e.target.value))} aria-label="초당 프레임 수" />
        </label>
      </div>
      <div className="anim-downloads">
        <button type="button" className="btn btn-sm btn-ghost-dark" onClick={downloadGif} disabled={!ready || !!busy}>
          <Icon name="download" size={14} /> {busy === 'gif' ? 'GIF 만드는 중…' : 'GIF'}
        </button>
        <button type="button" className="btn btn-sm btn-ghost-dark" onClick={downloadZip} disabled={!ready || !!busy}>
          <Icon name="download" size={14} /> {busy === 'zip' ? '압축 중…' : 'PNG 시퀀스(zip)'}
        </button>
      </div>
    </div>
  )
}
