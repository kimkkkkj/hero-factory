import { useEffect, useState } from 'react'
import { generationApi } from '../api'

/** 인증이 필요한 생성 결과 이미지를 blob으로 받아 표시한다. */
export default function useAuthImage(id, variant = 'result', enabled = true) {
  const [state, setState] = useState({ url: null, error: null, loading: false })
  useEffect(() => {
    if (!id || !enabled) return undefined
    let url = null
    let alive = true
    setState({ url: null, error: null, loading: true })
    generationApi
      .image(id, variant)
      .then((res) => {
        url = URL.createObjectURL(res.data)
        if (alive) setState({ url, error: null, loading: false })
        else URL.revokeObjectURL(url)
      })
      .catch((e) => alive && setState({ url: null, error: e.message, loading: false }))
    return () => {
      alive = false
      if (url) URL.revokeObjectURL(url)
    }
  }, [id, variant, enabled])
  return state
}
