import axios from 'axios'

// 항상 상대 경로: <base>/api  (개발: Vite 프록시, 배포: nginx /herofactory/api → backend)
export const API_BASE = `${import.meta.env.BASE_URL}api`
export const TOKEN_KEY = 'hf_token'

const client = axios.create({ baseURL: API_BASE, timeout: 30000 })

client.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

let onUnauthorized = null
export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn
}

/** 백엔드 공통 응답 { success, data, error } 를 풀고, 에러는 ApiError로 통일한다. */
export class ApiError extends Error {
  constructor(message, { status, code } = {}) {
    super(message)
    this.status = status
    this.code = code
  }
}

async function errorFrom(err) {
  if (err.response) {
    let body = err.response.data
    if (body instanceof Blob) {
      try {
        body = JSON.parse(await body.text())
      } catch {
        body = null
      }
    }
    const status = err.response.status
    if (status === 401 && onUnauthorized) onUnauthorized()
    const message =
      body?.error?.message ||
      (status === 404 ? '요청한 정보를 찾을 수 없어요.' : status >= 500 ? '서버에 문제가 생겼어요. 잠시 후 다시 시도해 주세요.' : '요청을 처리하지 못했어요.')
    return new ApiError(message, { status, code: body?.error?.code })
  }
  if (err.code === 'ECONNABORTED') return new ApiError('응답이 너무 늦어요. 잠시 후 다시 시도해 주세요.', { code: 'TIMEOUT' })
  return new ApiError('서버에 연결할 수 없어요. 인터넷 연결을 확인해 주세요.', { code: 'NETWORK' })
}

export async function request(config) {
  try {
    const res = await client.request(config)
    if (config.responseType === 'blob') return res
    return res.data?.data
  } catch (err) {
    throw await errorFrom(err)
  }
}

export const http = {
  get: (url, params) => request({ method: 'get', url, params }),
  post: (url, data, config = {}) => request({ method: 'post', url, data, ...config }),
  put: (url, data) => request({ method: 'put', url, data }),
  patch: (url, data) => request({ method: 'patch', url, data }),
  del: (url, data) => request({ method: 'delete', url, data }),
  blob: (url, params) => request({ method: 'get', url, params, responseType: 'blob', timeout: 60000 }),
}

export default client
