import { DIMENSIONS } from '../model/index.js'
import type { Dimension, PostFile, PostKind } from '../model/index.js'
import { countryArtefactsFor } from './income-gaps.js'
import type { GapCell } from './income-gaps.js'
import type { LastingCase } from './lasting-reading.js'

/**
 * Which post comes next, and which cases it holds. The daily run reads this
 * and never picks a subject itself, so the order of the posts is a rule and
 * not a taste. See D196.
 */

/** A gap narrower than this, in points, is too close to the peers to explain. */
export const GAP_FLOOR = 10

/** Cases per side in a country or capability post. Two keeps a post short (D201). */
export const CASES_PER_SIDE = 2

/** A country post does not lead on a capability any of this many posts before it led on (D201). */
export const LEAD_MEMORY = 3

const byWidth = (direction: 'above' | 'below') => (a: GapCell, b: GapCell) =>
  (direction === 'above' ? b.gap - a.gap : a.gap - b.gap) || a.iso3.localeCompare(b.iso3)

const usable = (c: GapCell): boolean =>
  Math.abs(c.gap) >= GAP_FLOOR && countryArtefactsFor(c.iso3, c.dimension).length === 0

function side(cells: readonly GapCell[], direction: 'above' | 'below', count: number): GapCell[] {
  return cells
    .filter((c) => usable(c) && (direction === 'above' ? c.gap > 0 : c.gap < 0))
    .sort(byWidth(direction))
    .slice(0, count)
}

/** One country's widest gaps on each side, and the capabilities it sits level with its peers on. */
export function countryCases(cells: readonly GapCell[], iso3: string, count = CASES_PER_SIDE) {
  const own = cells.filter((c) => c.iso3 === iso3)
  return {
    above: side(own, 'above', count),
    below: side(own, 'below', count),
    level: own.filter((c) => Math.abs(c.gap) < GAP_FLOOR).map((c) => c.dimension),
    scored: own.length,
  }
}

/** Every capability for one country, against its income peers, nulls where there is no usable gap (D201). */
export function countryProfile(cells: readonly GapCell[], iso3: string) {
  return {
    iso3,
    gapFloor: GAP_FLOOR,
    rows: DIMENSIONS.map((dimension) => {
      const c = cells.find((x) => x.iso3 === iso3 && x.dimension === dimension)
      return c
        ? { dimension, score: c.score, peerMedian: c.peerMedian, gap: c.gap, confidence: c.confidence }
        : { dimension, score: null, peerMedian: null, gap: null, confidence: null }
    }),
  }
}

/** One capability's widest gaps on each side, one country each by construction. */
export function capabilityCases(cells: readonly GapCell[], dimension: Dimension, count = CASES_PER_SIDE) {
  const own = cells.filter((c) => c.dimension === dimension)
  return {
    above: side(own, 'above', count),
    below: side(own, 'below', count),
    level: own.filter((c) => Math.abs(c.gap) < GAP_FLOOR).length,
    scored: own.length,
  }
}

/**
 * Country order: the country whose widest usable gap is widest comes first.
 * A country with no usable gap on either side never gets a country post.
 */
export function countryQueue(cells: readonly GapCell[], lasting: readonly LastingCase[] = []): string[] {
  const rank = (list: ReadonlyArray<{ iso3: string; gap: number }>): string[] => {
    const widest = new Map<string, number>()
    for (const c of list) widest.set(c.iso3, Math.max(widest.get(c.iso3) ?? 0, Math.abs(c.gap)))
    return [...widest.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([iso3]) => iso3)
  }
  /* Countries with an exception that lasts come first, then the rest (D214). */
  return [...new Set([...rank(lasting.filter((c) => c.reading === 'lasting')), ...rank(cells.filter(usable))])]
}

/** The capability a country's widest usable gap is on. */
function leadingDimension(cells: readonly GapCell[], iso3: string): Dimension | null {
  const own = cells.filter((c) => c.iso3 === iso3 && usable(c)).sort((a, b) => Math.abs(b.gap) - Math.abs(a.gap))
  return own[0]?.dimension ?? null
}

/** The capability a published post led on: its widest gap block. */
function postLead(post: PostFile): Dimension | null {
  const gaps = post.blocks.flatMap((b) => (b.type === 'gap' ? [b.gap] : []))
  return gaps.sort((a, b) => Math.abs(b.gap) - Math.abs(a.gap))[0]?.dimension ?? null
}

export type NextPost = { kind: Extract<PostKind, 'country' | 'capability'>; subject: string }

/**
 * Monday is a capability, every other day a country. Each walks its queue
 * and takes the first subject no post of that kind has had. When a queue is
 * spent it starts again from the subject posted longest ago.
 */
export function nextPost(
  date: string,
  posts: readonly PostFile[],
  cells: readonly GapCell[],
  lasting: readonly LastingCase[] = [],
): NextPost {
  const monday = new Date(`${date}T12:00:00Z`).getUTCDay() === 1
  const kind: NextPost['kind'] = monday ? 'capability' : 'country'
  const queue: string[] = monday ? [...DIMENSIONS] : countryQueue(cells, lasting)
  const last = new Map<string, string>()
  for (const p of posts) if (p.kind === kind && p.subject && p.date < date) last.set(p.subject, p.date)
  /* A country post skips a country that would lead on the same capability as
   * one of the last LEAD_MEMORY posts, so the run does not tell one story four
   * times in a week (D201). If every fresh country would, the rule yields. */
  const recent = new Set(
    [...posts]
      .filter((p) => p.date < date)
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, LEAD_MEMORY)
      .map(postLead)
      .filter((d): d is Dimension => d !== null),
  )
  const freshAll = queue.filter((s) => !last.has(s))
  const fresh = monday ? freshAll[0] : (freshAll.find((s) => !recent.has(leadingDimension(cells, s) as Dimension)) ?? freshAll[0])
  if (fresh) return { kind, subject: fresh }
  const oldest = [...queue].sort((a, b) => (last.get(a) ?? '').localeCompare(last.get(b) ?? ''))[0]
  if (!oldest) throw new Error(`no subject for a ${kind} post`)
  return { kind, subject: oldest }
}
