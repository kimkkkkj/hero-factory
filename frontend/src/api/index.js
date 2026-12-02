import { API_BASE, http } from './client'

/** 상점 상품 이미지처럼 공개된 파일의 절대 URL(앱 base path 포함). */
export function fileUrl(path) {
  if (!path) return ''
  if (path.startsWith('http')) return path
  return `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`
}

export const authApi = {
  signup: (body) => http.post('/auth/signup', body),
  login: (body) => http.post('/auth/login', body),
  demo: () => http.post('/auth/demo'),
  me: () => http.get('/users/me'),
  guideDone: (done = true) => http.patch('/users/me/guide', { done }),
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
}

export const shareApi = {
  get: (token) => http.get(`/share/${token}`),
  imageUrl: (token, variant = 'result') => `${API_BASE}/share/${token}/image?variant=${variant}`,
}

export const storeApi = {
  home: () => http.get('/store/home'),
  products: (params) => http.get('/products', params),
  product: (id) => http.get(`/products/${id}`),
  reviews: (id) => http.get(`/products/${id}/reviews`),
  addReview: (id, body) => http.post(`/products/${id}/reviews`, body),
  productInquiries: (id) => http.get(`/products/${id}/inquiries`),
  register: (body) => http.post('/products', body),
  mySales: () => http.get('/me/sales'),
  download: (id) => http.blob(`/me/products/${id}/download`),
}

export const cartApi = {
  list: () => http.get('/cart'),
  count: () => http.get('/cart/count'),
  add: (body) => http.post('/cart', body),
  update: (id, quantity) => http.patch(`/cart/${id}`, { quantity }),
  remove: (id) => http.del(`/cart/${id}`),
}

export const orderApi = {
  create: (items) => http.post('/orders', { items }),
  pay: (id) => http.post(`/orders/${id}/pay`),
  cancel: (id) => http.post(`/orders/${id}/cancel`),
  list: () => http.get('/orders'),
  get: (id) => http.get(`/orders/${id}`),
}

export const subscriptionApi = {
  plans: () => http.get('/subscriptions/plans'),
  me: () => http.get('/subscriptions/me'),
  subscribe: (plan) => http.post('/subscriptions', { plan }),
  cancel: () => http.post('/subscriptions/cancel'),
}

export const noticeApi = {
  list: (params) => http.get('/notices', params),
  get: (id) => http.get(`/notices/${id}`),
}

export const inquiryApi = {
  mine: () => http.get('/inquiries'),
  create: (body) => http.post('/inquiries', body),
  remove: (id) => http.del(`/inquiries/${id}`),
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
  products: (params) => http.get('/admin/products', params),
  productStatus: (id, status) => http.patch(`/admin/products/${id}/status`, { status }),
  generations: (params) => http.get('/admin/generations', params),
  limits: () => http.get('/admin/limits'),
  inquiries: (params) => http.get('/admin/inquiries', params),
  answer: (id, answer) => http.post(`/admin/inquiries/${id}/answer`, { answer }),
  createNotice: (body) => http.post('/admin/notices', body),
  updateNotice: (id, body) => http.put(`/admin/notices/${id}`, body),
  deleteNotice: (id) => http.del(`/admin/notices/${id}`),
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
