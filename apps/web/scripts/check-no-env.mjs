// The OpenNext build copies .env files from the app into the Worker bundle.
// Stop the Worker build when one exists, so no local secret ships. Build from
// a clean clone or CI; Worker secrets go in `wrangler secret`.
import { existsSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const app = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const names = ['.env', '.env.local', '.env.production', '.env.production.local']
const found = [app, resolve(app, '../..')].flatMap((dir) =>
  names.map((name) => resolve(dir, name)).filter((path) => existsSync(path)),
)
if (found.length > 0) {
  console.error(`Worker build stopped: the OpenNext build would bundle these env files:\n${found.join('\n')}`)
  console.error('Build from a clean clone, or move the files away first.')
  process.exit(1)
}
