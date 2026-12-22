// The Worker entry: the OpenNext handler behind Workers Caching.
//
// Every page renders per request, but the data changes only with a deploy, so
// one render serves everybody until the next one. `cache` in wrangler.jsonc
// puts Cloudflare's cache in front of this Worker: a hit runs no code and
// costs no CPU. The key holds the Worker version, so a deploy starts empty.
// The time is set here, not in next.config.ts, because `headers()` there also
// marks error pages.
import handler from './.open-next/worker.js'

export * from './.open-next/worker.js'

const PAGE_TTL_S = 86_400
/** Share of successful requests that write a log line. Errors always do. */
const LOG_SAMPLE = 0.01

/** Only a complete public answer to a plain GET. /mcp is a protocol, not a page. */
function cacheable(request, response) {
  return (
    request.method === 'GET' &&
    response.status === 200 &&
    !response.headers.has('set-cookie') &&
    new URL(request.url).pathname !== '/mcp'
  )
}

function log(request, status) {
  if (status < 500 && Math.random() >= LOG_SAMPLE) return
  const line = JSON.stringify({ method: request.method, path: new URL(request.url).pathname, status })
  if (status >= 500) console.error(line)
  else console.log(line)
}

export default {
  async fetch(request, env, ctx) {
    const response = await handler.fetch(request, env, ctx)
    log(request, response.status)
    if (!cacheable(request, response)) return response
    const cached = new Response(response.body, response)
    // Read by Cloudflare only and removed before the browser sees it.
    cached.headers.set('cloudflare-cdn-cache-control', `public, max-age=${PAGE_TTL_S}`)
    return cached
  },
}
