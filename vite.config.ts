import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

function localMediaProxy(): Plugin {
  return {
    name: 'local-media-proxy',
    configureServer(server) {
      server.middlewares.use('/api/proxy', async (req, res) => {
        try {
          const reqUrl = new URL(req.url ?? '', 'http://localhost:5173')
          const target = reqUrl.searchParams.get('url')
          if (!target || !/^https?:\/\//i.test(target)) {
            res.statusCode = 400
            res.end('Falta el parámetro ?url= válido')
            return
          }

          const targetUrl = new URL(target)
          const headers: Record<string, string> = {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
            Referer: `${targetUrl.origin}/`,
            Origin: targetUrl.origin,
            Accept: '*/*',
          }
          if (req.headers.range) {
            headers.Range = String(req.headers.range)
          }

          const upstream = await fetch(target, {
            headers,
            redirect: 'follow',
          })

          res.statusCode = upstream.status
          res.setHeader('Access-Control-Allow-Origin', '*')
          res.setHeader('Access-Control-Allow-Headers', '*')
          res.setHeader('Access-Control-Expose-Headers', '*')

          const contentType = upstream.headers.get('content-type') || 'application/octet-stream'
          res.setHeader('Content-Type', contentType)

          const acceptRanges = upstream.headers.get('accept-ranges')
          if (acceptRanges) res.setHeader('Accept-Ranges', acceptRanges)
          const contentRange = upstream.headers.get('content-range')
          if (contentRange) res.setHeader('Content-Range', contentRange)
          const contentLength = upstream.headers.get('content-length')
          if (contentLength) res.setHeader('Content-Length', contentLength)

          const isM3u8 =
            contentType.includes('mpegurl') ||
            /\.m3u8(?:$|\?|#)/i.test(target)

          if (isM3u8) {
            const text = await upstream.text()
            const rewritten = text
              .split('\n')
              .map((line) => {
                const trimmed = line.trim()
                if (!trimmed || trimmed.startsWith('#')) {
                  return line.replace(/URI="([^"]+)"/g, (_, uri: string) => {
                    const abs = new URL(uri, target).href
                    return `URI="/api/proxy?url=${encodeURIComponent(abs)}"`
                  })
                }
                const abs = new URL(trimmed, target).href
                return `/api/proxy?url=${encodeURIComponent(abs)}`
              })
              .join('\n')
            res.removeHeader('Content-Length')
            res.end(rewritten)
            return
          }

          if (!upstream.body) {
            res.end()
            return
          }
          const reader = upstream.body.getReader()
          while (true) {
            const { done, value } = await reader.read()
            if (done) break
            res.write(value)
          }
          res.end()
        } catch (err) {
          res.statusCode = 502
          res.setHeader('Access-Control-Allow-Origin', '*')
          res.end(err instanceof Error ? err.message : 'Error en el proxy local')
        }
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localMediaProxy()],
})