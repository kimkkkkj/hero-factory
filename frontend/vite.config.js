import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// 배포 주소 https://kgjdev.com/herofactory 에 맞춰 base path를 /herofactory/ 로 둔다.
// API는 항상 상대 경로(<base>/api)로 부르고, 개발 중에는 아래 프록시가 backend(8080)로 넘긴다.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const base = env.VITE_BASE_PATH || '/herofactory/'
  const backend = env.VITE_BACKEND_URL || 'http://localhost:8080'
  return {
    base,
    plugins: [react()],
    server: {
      port: 5173,
      proxy: {
        [`${base}api`]: {
          target: backend,
          changeOrigin: true,
          rewrite: (path) => path.replace(new RegExp(`^${base}`), '/'),
        },
      },
    },
    preview: {
      port: 4173,
      proxy: {
        [`${base}api`]: {
          target: backend,
          changeOrigin: true,
          rewrite: (path) => path.replace(new RegExp(`^${base}`), '/'),
        },
      },
    },
    build: {
      chunkSizeWarningLimit: 900,
    },
  }
})
