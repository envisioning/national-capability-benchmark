import { COUNTRIES } from '../model/countries.js'
import { DIMENSIONS } from '../model/dimensions.js'
import { INDICATORS, countedForCoverage, isScored } from '../model/indicators.js'
import { FRAME_MIN_POPULATION } from '../model/world.js'
import type { WorldEconomy, WorldFile } from '../model/world.js'

/**
 * How much of the world the benchmark covers, read from the registry, the
 * scored output and the world file together. The viewer calls this at request
 * time, so the reading follows every frame change and every release without a
 * step of its own. See D204.
 */

/**
 * - `complete`: in the frame, a score in all nine capabilities.
 * - `partial`: in the frame, fewer than nine scores.
 * - `eligible`: outside the frame, a million people or more (D153).
 * - `small`: outside the frame, under a million people.
 * - `unlisted`: outside the frame and outside the World Bank's list.
 */
export type CoverageStatus = 'complete' | 'partial' | 'eligible' | 'small' | 'unlisted'

export const COVERAGE_STATUSES: readonly CoverageStatus[] = ['complete', 'partial', 'eligible', 'small', 'unlisted']

export type EconomyCoverage = {
  iso3: string
  iso2: string
  name: string
  region: string
  incomeGroup: string | null
  population: number | null
  status: CoverageStatus
  inFrame: boolean
  /** Capabilities with a published score, of nine. Null outside the frame. */
  scores: number | null
  /**
   * One cell per capability, in registry order: `scored`, `floor` (in the
   * frame, too few rows to publish a score) or null outside the frame.
   */
  cells: (CellStatus | null)[]
  /**
   * Indicator rows observed across the nine capabilities, of `rowsScored`.
   * Null outside the frame, where the project holds no observations.
   */
  rows: number | null
}

export type CellStatus = 'scored' | 'floor'

/** A part of a whole, with the share it makes. */
export type Share = { covered: number; total: number; share: number }

export type RegionCoverage = {
  region: string
  economies: EconomyCoverage[]
  inFrame: number
}

export type Completeness = {
  /** When the world file was fetched. */
  worldGeneratedAt: string
  economies: EconomyCoverage[]
  regions: RegionCoverage[]
  counts: Record<CoverageStatus, number>
  /** Frame economies over every economy in the world file. */
  countries: Share
  /** Frame economies of a million or more over every economy of a million or more. */
  eligible: Share
  /** People in frame economies over people in every economy with a population. */
  population: Share
  /** Published capability scores over nine per frame economy. */
  scores: Share
  /**
   * Scored rows in the registry: every row a country can hold today. A
   * country's `rows` is read against this. See D206.
   */
  rowsScored: number
  /** Scored rows over every row the model asks: how much the benchmark can measure at all. See D206. */
  measurable: Share
  /**
   * Indicator rows the model asks of every country: the coverage denominator
   * the scorer uses, scored rows and declared gaps, summed over the nine.
   */
  rowsAsked: number
  /** Frame countries the world file does not list. A non-empty list is a fault to fix. */
  missingFromWorld: string[]
}

/** The minimum the builder needs from a scored country: its code and which capabilities publish. */
export type ScoredCountry = {
  iso3: string
  dimensions: Partial<Record<string, { score: number | null; observedIndicators?: number } | undefined>>
}

const share = (covered: number, total: number): Share => ({
  covered,
  total,
  share: total > 0 ? covered / total : 0,
})

const STATUS_ORDER = Object.fromEntries(COVERAGE_STATUSES.map((s, i) => [s, i])) as Record<CoverageStatus, number>

export function buildCompleteness(
  world: WorldFile,
  scored: readonly ScoredCountry[],
  frame: readonly { iso3: string; name: string }[] = COUNTRIES,
): Completeness {
  const frameNames = new Map(frame.map((c) => [c.iso3, c.name]))
  const cellsOf = new Map(
    scored.map((c) => [
      c.iso3,
      DIMENSIONS.map((d): CellStatus => {
        const score = c.dimensions[d]?.score
        return score !== null && score !== undefined ? 'scored' : 'floor'
      }),
    ]),
  )
  const floorRow: CellStatus[] = DIMENSIONS.map(() => 'floor')
  const rowsOf = new Map(
    scored.map((c) => [c.iso3, DIMENSIONS.reduce((sum, d) => sum + (c.dimensions[d]?.observedIndicators ?? 0), 0)]),
  )

  const statusOf = (e: WorldEconomy, inFrame: boolean, scores: number): CoverageStatus => {
    if (inFrame) return scores === DIMENSIONS.length ? 'complete' : 'partial'
    if (e.population === null) return 'unlisted'
    return e.population >= FRAME_MIN_POPULATION ? 'eligible' : 'small'
  }

  const economies: EconomyCoverage[] = world.economies.map((e) => {
    const inFrame = frameNames.has(e.iso3)
    const cells = inFrame ? (cellsOf.get(e.iso3) ?? floorRow) : DIMENSIONS.map(() => null)
    const scores = inFrame ? cells.filter((cell) => cell === 'scored').length : null
    return {
      iso3: e.iso3,
      iso2: e.iso2,
      name: frameNames.get(e.iso3) ?? e.name,
      region: e.region,
      incomeGroup: e.incomeGroup,
      population: e.population,
      status: statusOf(e, inFrame, scores ?? 0),
      inFrame,
      scores,
      cells,
      rows: inFrame ? (rowsOf.get(e.iso3) ?? 0) : null,
    }
  })

  /* Sort by the story: covered first, then by size, missing last. */
  economies.sort(
    (a, b) =>
      STATUS_ORDER[a.status] - STATUS_ORDER[b.status] ||
      (b.population ?? -1) - (a.population ?? -1) ||
      a.name.localeCompare(b.name),
  )

  const listed = new Set(world.economies.map((e) => e.iso3))
  const missingFromWorld = frame.map((c) => c.iso3).filter((iso3) => !listed.has(iso3))

  const counts = Object.fromEntries(COVERAGE_STATUSES.map((s) => [s, 0])) as Record<CoverageStatus, number>
  for (const e of economies) counts[e.status]++

  const inFrame = economies.filter((e) => e.inFrame)
  const big = economies.filter((e) => (e.population ?? 0) >= FRAME_MIN_POPULATION)
  const people = (list: EconomyCoverage[]) => list.reduce((sum, e) => sum + (e.population ?? 0), 0)

  const regionNames = [...new Set(economies.map((e) => e.region))]
  const regions = regionNames
    .map((region) => {
      const members = economies.filter((e) => e.region === region)
      return { region, economies: members, inFrame: members.filter((e) => e.inFrame).length }
    })
    .sort((a, b) => b.economies.length - a.economies.length || a.region.localeCompare(b.region))

  return {
    worldGeneratedAt: world.generatedAt,
    economies,
    regions,
    counts,
    countries: share(inFrame.length, economies.length),
    eligible: share(big.filter((e) => e.inFrame).length, big.length),
    population: share(people(inFrame), people(economies)),
    scores: share(
      inFrame.reduce((sum, e) => sum + (e.scores ?? 0), 0),
      inFrame.length * DIMENSIONS.length,
    ),
    rowsScored: INDICATORS.filter(isScored).length,
    measurable: share(INDICATORS.filter(isScored).length, countedForCoverage(INDICATORS).length),
    rowsAsked: countedForCoverage(INDICATORS).length,
    missingFromWorld,
  }
}
