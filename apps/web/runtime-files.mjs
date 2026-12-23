/**
 * The repository files the viewer reads at request time, as globs relative to
 * the repository root. One list for both hosts:
 *
 * - `next.config.ts` turns it into `outputFileTracingIncludes`, so a Node
 *   deployment ships the files beside the functions.
 * - `scripts/copy-runtime-files.mjs` copies the same files into the Worker's
 *   static assets under `/_files/`, where `src/lib/files.ts` fetches them
 *   through the ASSETS binding.
 *
 * A file the viewer reads that is missing here is silent on both hosts: the
 * page renders its empty state and nothing errors. Observations are absent on
 * purpose: 9 MB the viewer never opens.
 */
export const RUNTIME_FILES = [
  'data/out/index.json',
  'data/out/diagnostics.json',
  'data/out/velocity.json',
  'data/out/leverage.json',
  'data/out/residual.json',
  'data/out/factor-history.json',
  'data/out/lasting.json',
  'data/out/history/*.json',
  'data/out/countries/*.json',
  'data/out/agenda/*.json',
  'data/out/agenda/*.md',
  'data/out/indicators/*.json',
  'data/out/subnational/*.json',
  'data/out/subnational/*/*.json',
  'data/out/institutions/*.json',
  'data/evidence/*.json',
  'data/posts/*.json',
  'data/world/*.json',
  'data/institutions/*.json',
  'data/out/delphi-applied.json',
  'data/out/brief/*.md',
  'CHANGELOG.md',
  'docs/KNOWN-ARTEFACTS.md',
  'docs/INFO-DESIGN.md',
  'docs/DECISIONS.md',
  // The static TTFs the OG cards read.
  'apps/web/src/app/fonts/*.ttf',
]

/** The asset path prefix the Worker serves the runtime files under. */
export const RUNTIME_FILES_PREFIX = '_files'
