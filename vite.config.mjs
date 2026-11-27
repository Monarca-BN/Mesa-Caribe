import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

function isPublicKey(key) {
  if (key.startsWith('sb_publishable_')) return true
  try {
    const [, payload] = key.split('.')
    return JSON.parse(Buffer.from(payload, 'base64url').toString()).role === 'anon'
  } catch {
    return false
  }
}

export default defineConfig(({ mode }) => {
  const envPrefix = ['VITE_SUPABASE_URL', 'VITE_SUPABASE_PUBLISHABLE_KEY']
  if (mode === 'demo') {
    return {
      plugins: [react(), tailwindcss()],
      envPrefix,
      define: Object.fromEntries(envPrefix.map(name => [`import.meta.env.${name}`, 'undefined'])),
    }
  }
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const url = env.VITE_SUPABASE_URL?.trim()
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()
  if (url || key) {
    if (!url || !key || !isPublicKey(key)) {
      throw new Error('Configura la URL de Supabase y una clave pública publishable o anon. Las claves privadas no se admiten.')
    }
    const projectUrl = new URL(url)
    const local = ['localhost', '127.0.0.1'].includes(projectUrl.hostname)
    if (projectUrl.protocol !== 'https:' && !(local && projectUrl.protocol === 'http:')) {
      throw new Error('La URL de Supabase debe usar HTTPS, excepto en el entorno local.')
    }
  }
  return { envPrefix, plugins: [react(), tailwindcss()] }
})
