import { writeFile } from 'node:fs/promises'
import { INDICATORS_BY_ID } from '../model/index.js'
import type { CountryResult, Dimension, IndicatorDef, Observation } from '../model/index.js'
import { MAP_PEER_COUNT, incomePeers } from './capability-map.js'
import type { IncomeRow } from './capability-map.js'
import { MAX_SCORED_VALUE_AGE } from './confidence.js'
import { gdpAt } from './history.js'
import { MIN_GAP_PEERS, countryArtefactsFor, incomeGaps } from './income-gaps.js'
import type { GapCell } from './income-gaps.js'
import type { Frame } from './normalize.js'
import { FILES } from './paths.js'
import { GAP_FLOOR } from './post-plan.js'
import { MIN_INDICATORS_FOR_SCORE, buildFrames } from './score.js'
import { mean, median, round } from './stats.js'
import { buildHistory, normalizedAt } from './trend.js'
import type { LastingCase, LastingFile, LastingYear } from './lasting-reading.js'

/**
 * Which exceptions last. A case is one country far from its income peers on
 * one capability. It is read again without each of its rows, and again 5 and
 * 10 years back. The rules were fixed before the first run: see D214.
 */

export const LASTING_SPANS = [5, 10] as const
/** The narrowest gap that still counts as the same exception. */
export const HOLD_FLOOR = GAP_FLOOR / 2
/** D22's limit on how old the value standing for a past year may be. */
const PAST_MAX_AGE = 5

type Position = { value: number; year: number }
type Read = (id: string, iso3: string, year: number, maxAge: number) => Position | null

export const holds = (now: number, then: number): boolean =>
  Math.sign(now) === Math.sign(then) && Math.abs(then) >= HOLD_FLOOR

/** The gap on a fixed set of rows, or null without enough peers. */
export function gapOn(
  rows: readonly string[],
  iso3: string,
  peers: readonly string[],
  at: (id: string, iso3: string) => number | null,
  minRows: number,
): number | null {
  const score = (country: string): number | null => {
    const values = rows.flatMap((id) => at(id, country) ?? [])
    return values.length >= minRows ? mean(values) : null
  }
  const own = score(iso3)
  const scores = peers.flatMap((p) => score(p) ?? [])
  if (own === null || scores.length < MIN_GAP_PEERS) return null
  return round(own - median(scores), 1)
}

/** The gap left when each row goes, one row at a time. */
function withoutEachRow(cell: GapCell, rows: string[], peers: string[], at: (id: string, iso3: string) => number | null) {
  return rows.map((id) => ({
    indicatorId: id,
    gap: gapOn(rows.filter((r) => r !== id), cell.iso3, peers, at, 1),
  }))
}

export function buildLasting(
  observations: Observation[],
  countries: readonly CountryResult[],
  income: readonly IncomeRow[],
  currentYear: number,
  datasetVersion: string,
  generatedAt = new Date().toISOString(),
): LastingFile {
  const frames = buildFrames(observations, { currentYear })
  const history = buildHistory(observations)
  const cache = new Map<string, Position | null>()
  const read: Read = (id, iso3, year, maxAge) => {
    const key = `${id}|${iso3}|${year}|${maxAge}`
    const hit = cache.get(key)
    if (hit !== undefined) return hit
    const cell = normalizedAt(INDICATORS_BY_ID[id] as IndicatorDef, history, iso3, year, maxAge, frames.get(id) as Frame)
    const out = cell ? { value: cell.normalized, year: cell.year } : null
    cache.set(key, out)
    return out
  }
  const byIso = new Map(countries.map((c) => [c.iso3, c]))
  /** The rows a score counts today: published values the age limit let through. */
  const rowsOf = (iso3: string, dimension: Dimension): string[] =>
    (byIso.get(iso3)?.dimensions[dimension]?.indicators ?? [])
      .filter((r) => r.normalized !== null && frames.has(r.indicatorId))
      .map((r) => r.indicatorId)

  const published = new Map<string, number>()
  for (const c of countries) {
    for (const [, d] of Object.entries(c.dimensions)) {
      for (const r of d.indicators) if (r.normalized !== null) published.set(`${r.indicatorId}|${c.iso3}`, r.normalized)
    }
  }
  const today = (id: string, iso3: string) => published.get(`${id}|${iso3}`) ?? null

  const pastIncome = new Map(
    LASTING_SPANS.map((span) => {
      const rows: IncomeRow[] = [...gdpAt(observations, currentYear - span)].map(([iso3, gdpPerCapita]) => ({
        iso3,
        gdpPerCapita,
        year: currentYear - span,
      }))
      return [span, rows] as const
    }),
  )

  const pastGap = (iso3: string, dimension: Dimension, span: number): LastingYear => {
    const year = currentYear - span
    const rows = rowsOf(iso3, dimension)
    const basket = rows.filter((id) => {
      const then = read(id, iso3, year, PAST_MAX_AGE)
      const now = read(id, iso3, currentYear, MAX_SCORED_VALUE_AGE)
      return then !== null && now !== null && then.year < now.year
    })
    const none = { year, gap: null, rows: basket, held: null }
    if (basket.length < MIN_INDICATORS_FOR_SCORE || basket.length / rows.length < 0.5) return none
    const peers = incomePeers(pastIncome.get(span as 5 | 10) ?? [], iso3, MAP_PEER_COUNT).peers.map((p) => p.iso3)
    const gap = gapOn(basket, iso3, peers, (id, c) => read(id, c, year, PAST_MAX_AGE)?.value ?? null, MIN_INDICATORS_FOR_SCORE)
    return { ...none, gap }
  }

  const all = incomeGaps(countries, income)
  const past = new Map(
    countries.flatMap((c) =>
      (Object.keys(c.dimensions) as Dimension[]).map((d) => [`${c.iso3}|${d}`, LASTING_SPANS.map((s) => pastGap(c.iso3, d, s))] as const),
    ),
  )

  const cases: LastingCase[] = all
    .filter((c) => Math.abs(c.gap) >= GAP_FLOOR && countryArtefactsFor(c.iso3, c.dimension).length === 0)
    .map((cell) => {
      const rows = rowsOf(cell.iso3, cell.dimension)
      const dropped = withoutEachRow(cell, rows, cell.peerScores.map((p) => p.iso3), today)
      const weak = dropped.filter((d) => d.gap === null || !holds(cell.gap, d.gap))
      const years = (past.get(`${cell.iso3}|${cell.dimension}`) as LastingYear[]).map((y) => ({
        ...y,
        held: y.gap === null ? null : holds(cell.gap, y.gap),
      }))
      const reading: LastingCase['reading'] =
        weak.length > 0 ? 'one-row'
        : years.some((y) => y.held === false) ? 'recent'
        : years.every((y) => y.held === true) ? 'lasting'
        : 'unread'
      return {
        iso3: cell.iso3,
        country: cell.country,
        dimension: cell.dimension,
        gap: cell.gap,
        score: cell.score,
        peerMedian: cell.peerMedian,
        rows,
        carriedBy: weak.map((d) => d.indicatorId),
        years,
        reading,
      }
    })
    .sort((a, b) => Math.abs(b.gap) - Math.abs(a.gap) || a.iso3.localeCompare(b.iso3))

  /* Chance: the same time test against every other country's past on the capability (D214, item 5). */
  const tested = cases.filter((c) => c.years.every((y) => y.held !== null))
  const chances = tested.flatMap((c) => {
    const others = countries.flatMap((o) => {
      const ys = o.iso3 === c.iso3 ? undefined : past.get(`${o.iso3}|${c.dimension}`)
      return ys && ys.every((y) => y.gap !== null) ? [ys.every((y) => holds(c.gap, y.gap as number))] : []
    })
    return others.length ? [others.filter(Boolean).length / others.length] : []
  })
  const share = (n: number, of: number) => (of ? round(n / of, 3) : null)
  const count = (r: LastingCase['reading']) => cases.filter((c) => c.reading === r).length

  return {
    generatedAt,
    datasetVersion,
    params: { currentYear, spans: [...LASTING_SPANS], gapFloor: GAP_FLOOR, holdFloor: HOLD_FLOOR, peers: MAP_PEER_COUNT },
    summary: {
      cases: cases.length,
      lasting: count('lasting'),
      recent: count('recent'),
      oneRow: count('one-row'),
      unread: count('unread'),
      timeTested: tested.length,
      heldShare: share(tested.filter((c) => c.years.every((y) => y.held)).length, tested.length),
      chanceShare: chances.length ? round(mean(chances), 3) : null,
    },
    cases,
  }
}

export async function writeLasting(output: LastingFile): Promise<void> {
  await writeFile(FILES.lasting, `${JSON.stringify(output, null, 2)}\n`, 'utf8')
}
