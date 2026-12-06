import { API_BASE, http } from './client'

export const authApi = {
  signup: (body) => http.post('/auth/signup', body),
  login: (body) => http.post('/auth/login', body),
  demo: () => http.post('/auth/demo'),
  // 비밀번호 찾기: 메일 설정이 있을 때만 켜진다
  resetStatus: () => http.get('/auth/password-reset'),
  requestReset: (email) => http.post('/auth/password-reset', { email }),
  confirmReset: (token, password) => http.post('/auth/password-reset/confirm', { token, password }),
  me: () => http.get('/users/me'),
  rename: (nickname) => http.patch('/users/me', { nickname }),
  changePassword: (current, next) => http.patch('/users/me/password', { current, next }),
  withdraw: (password) => http.del('/users/me', { password }),
  notifyPrefs: (prefs) => http.patch('/users/me/notifications', prefs),
  // 프로필 사진: v 는 캐시를 나누는 버전(바꿀 때마다 달라짐)
  avatar: (v) => http.blob('/users/me/avatar', { v }),
  uploadAvatar: (file) => {
    const form = new FormData()
    form.append('file', file)
    return http.put('/users/me/avatar', form)
  },
  removeAvatar: () => http.del('/users/me/avatar'),
}

export const generationApi = {
  create: (form) => http.post('/generations', form, { timeout: 60000 }),
  get: (id) => http.get(`/generations/${id}`),
  list: (params) => http.get('/generations', params),
  remove: (id) => http.del(`/generations/${id}`),
  share: (id, enabled) => http.patch(`/generations/${id}/share`, { enabled }),
  recommend: (prompt, mode) => http.post('/generations/recommend', { prompt, mode }, { timeout: 60000 }),
  image: (id, variant = 'result') => http.blob(`/generations/${id}/image`, { variant }),
  usage: () => http.get('/generations/usage'),
  exportAll: () => http.blob('/generations/export'),
}

export const shareApi = {
  get: (token) => http.get(`/share/${token}`),
  imageUrl: (token, variant = 'result') => `${API_BASE}/share/${token}/image?variant=${variant}`,
}

export const notificationApi = {
  list: () => http.get('/notifications'),
  unread: () => http.get('/notifications/unread-count'),
  read: (id) => http.post(`/notifications/${id}/read`),
  readAll: () => http.post('/notifications/read-all'),
}

export const adminApi = {
  dashboard: () => http.get('/admin/dashboard'),
  users: (params) => http.get('/admin/users', params),
  patchUser: (id, body) => http.patch(`/admin/users/${id}`, body),
  generations: (params) => http.get('/admin/generations', params),
  limits: () => http.get('/admin/limits'),
}

/** Blob 응답을 파일로 저장한다. */
export function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

export function filenameFrom(res, fallback) {
  const cd = res.headers?.['content-disposition'] || ''
  const m = /filename\*=UTF-8''([^;]+)|filename="?([^";]+)"?/i.exec(cd)
  return m ? decodeURIComponent(m[1] || m[2]) : fallback
}
