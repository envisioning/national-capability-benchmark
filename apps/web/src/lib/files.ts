import { existsSync } from 'node:fs'
import { readdir, readFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { getCloudflareContext } from '@opennextjs/cloudflare'
import { RUNTIME_FILES_PREFIX } from '../../runtime-files.mjs'

/**
 * Read the repository files the viewer needs at request time, on either host.
 *
 * Every path is relative to the repository root, for example
 * `data/out/index.json`. On Node (`next dev`, `next start`, Vercel) the file
 * comes from disk. On the Cloudflare Worker there is no disk: the build copies
 * the files listed in `runtime-files.mjs` into the static assets under
 * `/_files/`, with a `manifest.json` of every directory, and this module
 * fetches them through the ASSETS binding. A missing file throws an error with
 * `code: 'ENOENT'` on both hosts, so callers branch the same way.
 */

type AssetsBinding = { fetch: (input: string | URL) => Promise<Response> }

const onWorker = (): boolean =>
  typeof navigator !== 'undefined' && navigator.userAgent === 'Cloudflare-Workers'

function notFound(path: string): Error {
  return Object.assign(new Error(`ENOENT: ${path}`), { code: 'ENOENT' })
}

async function fetchAsset(path: string): Promise<Response> {
  const { env } = getCloudflareContext()
  const assets = (env as { ASSETS?: AssetsBinding }).ASSETS
  if (!assets) throw new Error('The Worker has no ASSETS binding.')
  const response = await assets.fetch(
    new URL(`/${RUNTIME_FILES_PREFIX}/${path.replace(/^\/+/, '')}`, 'https://assets.local'),
  )
  if (response.status === 404) throw notFound(path)
  if (!response.ok) throw new Error(`${path}: asset fetch answered ${response.status}`)
  return response
}

let manifest: Promise<Record<string, string[]>> | null = null

function loadManifest(): Promise<Record<string, string[]>> {
  manifest ??= fetchAsset('manifest.json')
    .then((response) => response.json() as Promise<Record<string, string[]>>)
    .catch((error: unknown) => {
      manifest = null
      throw error
    })
  return manifest
}

/**
 * The repository root on Node, decided once. A deployment can lay the files
 * out differently from a laptop: the working directory may be the app rather
 * than the repository. The first candidate that holds the scored index wins.
 */
let nodeRoot: string | null = null

async function repoRoot(): Promise<string> {
  if (nodeRoot) return nodeRoot
  const { DATA_DIR } = await import('@ncb/core/node')
  const dataDirs = [
    DATA_DIR,
    resolve(process.cwd(), 'data'),
    resolve(process.cwd(), '../../data'),
    resolve(dirname(process.cwd()), 'data'),
  ]
  const found = dataDirs.find((dir) => existsSync(resolve(dir, 'out/index.json'))) ?? DATA_DIR
  nodeRoot = dirname(found)
  return nodeRoot
}

/** One repository file as text. */
export async function readRepoText(path: string): Promise<string> {
  if (onWorker()) return (await fetchAsset(path)).text()
  return readFile(/* turbopackIgnore: true */ resolve(await repoRoot(), path), 'utf8')
}

/** One repository file as bytes. */
export async function readRepoBytes(path: string): Promise<ArrayBuffer> {
  if (onWorker()) return (await fetchAsset(path)).arrayBuffer()
  const buffer = await readFile(/* turbopackIgnore: true */ resolve(await repoRoot(), path))
  return buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer
}

/** The file names in one repository directory. */
export async function listRepoDir(path: string): Promise<string[]> {
  const dir = path.replace(/^\/+|\/+$/g, '')
  if (onWorker()) {
    const names = (await loadManifest())[dir]
    if (!names) throw notFound(dir)
    return names
  }
  return readdir(/* turbopackIgnore: true */ resolve(await repoRoot(), dir))
}

/**
 * Append text to a repository file, creating its directory. Node only: the
 * Worker has no writable disk, so there it throws with `code: 'EROFS'`.
 */
export async function appendRepoText(path: string, text: string): Promise<void> {
  if (onWorker()) {
    throw Object.assign(new Error(`EROFS: ${path}`), { code: 'EROFS' })
  }
  const { appendFile, mkdir } = await import('node:fs/promises')
  const target = resolve(await repoRoot(), path)
  await mkdir(dirname(target), { recursive: true })
  await appendFile(/* turbopackIgnore: true */ target, text, 'utf8')
}
