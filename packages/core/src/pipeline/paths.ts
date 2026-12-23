import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))

/** Repo root, from packages/core/src/pipeline. */
export const ROOT = resolve(here, '../../../..')
export const DATA_DIR = resolve(ROOT, 'data')
export const OBSERVATIONS_DIR = resolve(DATA_DIR, 'observations')
export const DELPHI_DIR = resolve(DATA_DIR, 'delphi')
export const RESEARCH_DIR = resolve(DATA_DIR, 'research')
export const RESEARCH_RUNS_DIR = resolve(RESEARCH_DIR, 'runs')
export const EVIDENCE_DIR = resolve(DATA_DIR, 'evidence')
export const POSTS_DIR = resolve(DATA_DIR, 'posts')
export const INSTITUTIONS_DIR = resolve(DATA_DIR, 'institutions')
/** Public AI fitness, a separate instrument from the benchmark (D168). */
export const FITNESS_DIR = resolve(DATA_DIR, 'fitness')
export const FITNESS_ITEMS_DIR = resolve(FITNESS_DIR, 'items')
/** Pinned source text for `grounded` mode: `{itemId}/{n}.txt`, n the 1-based index into the item's sources. */
export const FITNESS_SOURCES_DIR = resolve(FITNESS_DIR, 'sources')
export const FITNESS_RUNS_DIR = resolve(FITNESS_DIR, 'runs')
export const FITNESS_GRADES_DIR = resolve(FITNESS_DIR, 'grades')
/** The world the frame is a part of, every economy in or out of it. See D204. */
export const WORLD_DIR = resolve(DATA_DIR, 'world')
export const SNAPSHOT_DIR = resolve(OBSERVATIONS_DIR, 'snapshots')
export const OUT_DIR = resolve(DATA_DIR, 'out')
export const COUNTRY_OUT_DIR = resolve(OUT_DIR, 'countries')
export const INDICATOR_OUT_DIR = resolve(OUT_DIR, 'indicators')
export const SUBNATIONAL_OUT_DIR = resolve(OUT_DIR, 'subnational')
export const AGENDA_OUT_DIR = resolve(OUT_DIR, 'agenda')
export const INSTITUTION_OUT_DIR = resolve(OUT_DIR, 'institutions')
export const SCHEMA_OUT_DIR = resolve(OUT_DIR, 'schema')
export const BRIEF_OUT_DIR = resolve(OUT_DIR, 'brief')
export const HISTORY_OUT_DIR = resolve(OUT_DIR, 'history')
/** Profiles and the gate. Never read by scoring or the viewer (D168). */
export const FITNESS_OUT_DIR = resolve(OUT_DIR, 'fitness')

export const FILES = {
  worldBank: resolve(OBSERVATIONS_DIR, 'worldbank.json'),
  vdem: resolve(OBSERVATIONS_DIR, 'vdem-cy-core.json'),
  unctad: resolve(OBSERVATIONS_DIR, 'unctad-concentration.json'),
  oecdGrs: resolve(OBSERVATIONS_DIR, 'oecd-grs-tax-fill.json'),
  oecdWdd: resolve(OBSERVATIONS_DIR, 'oecd-wdd-top10.json'),
  ilostat: resolve(OBSERVATIONS_DIR, 'ilostat-ltu.json'),
  ilostatInformal: resolve(OBSERVATIONS_DIR, 'ilostat-informality.json'),
  atlas: resolve(OBSERVATIONS_DIR, 'atlas-new-export-products.json'),
  openalex: resolve(OBSERVATIONS_DIR, 'openalex-citation-impact.json'),
  github: resolve(OBSERVATIONS_DIR, 'github-innovation-graph.json'),
  manual: resolve(OBSERVATIONS_DIR, 'manual.json'),
  revisions: resolve(OBSERVATIONS_DIR, 'revisions.json'),
  delphiLatest: resolve(DELPHI_DIR, 'latest.json'),
  researchInventory: resolve(RESEARCH_DIR, 'inventory.json'),
  evidence: resolve(EVIDENCE_DIR, 'records.json'),
  /** Grid cells closed without a record: what was searched and why nothing passed. See D135. */
  evidenceSearched: resolve(EVIDENCE_DIR, 'searched.json'),
  institutionsBrazil: resolve(INSTITUTIONS_DIR, 'BRA.json'),
  /** The bodies no country owns, held once and reached by id. See D107. */
  institutionsGlobal: resolve(INSTITUTIONS_DIR, 'global.json'),
  /** Every World Bank economy with its latest population, written by `bench world fetch`. See D204. */
  world: resolve(WORLD_DIR, 'economies.json'),
  index: resolve(OUT_DIR, 'index.json'),
  flatTable: resolve(OUT_DIR, 'table.csv'),
  diagnostics: resolve(OUT_DIR, 'diagnostics.json'),
  /** The factor test at every committed dataset release, read from git on `bench diagnose`. See D137. */
  factorHistory: resolve(OUT_DIR, 'factor-history.json'),
  report: resolve(OUT_DIR, 'report.md'),
  /** The Delphi run restricted to the estimates that apply to this dataset (D160). */
  delphiApplied: resolve(OUT_DIR, 'delphi-applied.json'),
  velocity: resolve(OUT_DIR, 'velocity.json'),
  leverage: resolve(OUT_DIR, 'leverage.json'),
  residual: resolve(OUT_DIR, 'residual.json'),
  /** Cohort aggregates and the holdout test of the reconstructed history. See D174. */
  historyIndex: resolve(HISTORY_OUT_DIR, 'index.json'),
  /** Capability change read against income change, in aggregate. See D175. */
  movers: resolve(HISTORY_OUT_DIR, 'movers.json'),
  /** Every exception, read again row by row and 5 and 10 years back. See D214. */
  lasting: resolve(OUT_DIR, 'lasting.json'),
  datapackage: resolve(OUT_DIR, 'datapackage.json'),
  subnationalIndex: resolve(SUBNATIONAL_OUT_DIR, 'index.json'),
}

/** One country-specific institutional network. */
export function institutionFile(iso3: string): string {
  return resolve(INSTITUTIONS_DIR, `${iso3.toUpperCase()}.json`)
}

/** One file per country, so a page loads what it needs and nothing else. See D27. */
export function countryFile(iso3: string): string {
  return resolve(COUNTRY_OUT_DIR, `${iso3.toUpperCase()}.json`)
}

/** One country's reconstructed history. Provisional and offline. See D174. */
export function historyFile(iso3: string): string {
  return resolve(HISTORY_OUT_DIR, `${iso3.toUpperCase()}.json`)
}

/** One file per indicator, holding every country's value for it. See D30. */
export function indicatorFile(id: string): string {
  return resolve(INDICATOR_OUT_DIR, `${id}.json`)
}

/** One subnational file per country and indicator. */
export function subnationalFile(iso3: string, indicatorId: string): string {
  return resolve(SUBNATIONAL_OUT_DIR, iso3.toUpperCase(), `${indicatorId}.json`)
}

/** The language-neutral agenda, one file per country. See D35. */
export function agendaFile(iso3: string): string {
  return resolve(AGENDA_OUT_DIR, `${iso3.toUpperCase()}.json`)
}

/**
 * One institution explorer feed per country per lexicon.
 *
 * The feed carries rendered labels, so language is chosen at write time. The
 * language-neutral artefact is the institution map itself. See D82.
 */
export function institutionExplorerFile(iso3: string, lang: string): string {
  return resolve(INSTITUTION_OUT_DIR, `${iso3.toUpperCase()}.${lang}.json`)
}

/** One rendered agenda per country per lexicon. See D35. */
export function agendaDoc(iso3: string, lang: string): string {
  return resolve(AGENDA_OUT_DIR, `${iso3.toUpperCase()}.${lang}.md`)
}

/** The two-page brief in one language. See D163. */
export function briefDoc(lang: string): string {
  return resolve(BRIEF_OUT_DIR, `brief.${lang}.md`)
}
