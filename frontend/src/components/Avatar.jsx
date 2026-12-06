import { useEffect, useState } from 'react'
import { authApi } from '../api'

// 버전(user.avatar)별로 한 번만 받는다: 왼쪽 메뉴 · 마이페이지가 같은 사진을 나눠 쓴다
const cache = new Map()

function load(version) {
  if (!cache.has(version)) {
    const p = authApi.avatar(version).then((res) => URL.createObjectURL(res.data))
    p.catch(() => cache.delete(version))
    cache.set(version, p)
  }
  return cache.get(version)
}

/** 프로필 얼굴: 사진이 있으면 사진, 없거나 못 받으면 닉네임 첫 글자. 바깥 원 모양은 부모가 정한다 */
export default function AvatarFace({ user }) {
  const version = user?.avatar || null
  const [url, setUrl] = useState(null)
  useEffect(() => {
    if (!version) return undefined
    let alive = true
    load(version)
      .then((u) => alive && setUrl(u))
      .catch(() => alive && setUrl(null))
    return () => {
      alive = false
    }
  }, [version])
  if (version && url) return <img className="av-img" src={url} alt="" draggable={false} />
  return user?.nickname?.slice(0, 1) ?? ''
}
