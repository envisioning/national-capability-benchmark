// Copy the files the viewer reads at request time into the Worker's static
// assets, under /_files/, with a manifest of every directory. Runs after
// `opennextjs-cloudflare build`, before `wrangler deploy`. See src/lib/files.ts.
import { cp, glob, mkdir, rm, writeFile } from 'node:fs/promises'
import { dirname, posix, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { RUNTIME_FILES, RUNTIME_FILES_PREFIX } from '../runtime-files.mjs'

const app = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const root = resolve(app, '../..')
const out = resolve(app, '.open-next/assets', RUNTIME_FILES_PREFIX)

await rm(out, { recursive: true, force: true })

const files = new Set()
for (const pattern of RUNTIME_FILES) {
  for await (const path of glob(pattern, { cwd: root })) files.add(path.split('\\').join('/'))
}

const manifest = {}
for (const path of [...files].sort()) {
  const target = resolve(out, path)
  await mkdir(dirname(target), { recursive: true })
  await cp(resolve(root, path), target)
  const dir = posix.dirname(path)
  ;(manifest[dir] ??= []).push(posix.basename(path))
}
await writeFile(resolve(out, 'manifest.json'), JSON.stringify(manifest))

console.log(`copied ${files.size} runtime files into .open-next/assets/${RUNTIME_FILES_PREFIX}`)
