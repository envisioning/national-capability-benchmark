import { COUNTRY_ISO3, INDICATORS_BY_ID } from '../model/index.js'
import type { PostFile } from '../model/index.js'

/**
 * The rule that keeps a post tied to the data: every number its prose prints
 * must be a number the post stores, at the precision the prose prints it.
 * Stored numbers are every numeric field in the blocks, the post's named
 * figures, the sum of each gap's two largest drivers (prose says "these two
 * rows carry 36 of the 40 points"), each pair's score difference and row
 * differences, the count of each list, the numbers inside
 * unit names, and the ends of the 0 to 100 scale. See D195.
 */

const NUMBER = /\d[\d,]*(?:\.\d+)?/g

function numericLeaves(value: unknown, out: number[]): void {
  if (typeof value === 'number') out.push(value)
  else if (Array.isArray(value)) {
    out.push(value.length)
    for (const v of value) numericLeaves(v, out)
  } else if (value && typeof value === 'object') for (const v of Object.values(value)) numericLeaves(v, out)
  else if (typeof value === 'string') for (const m of value.match(NUMBER) ?? []) out.push(Number(m.replace(/,/g, '')))
}

/** The numbers a post may print. */
export function storedNumbers(post: PostFile): number[] {
  const out: number[] = [0, 100, ...Object.values(post.figures)]
  for (const block of post.blocks) {
    if (block.type === 'profile') {
      numericLeaves(block.profile, out)
      continue
    }
    if (block.type === 'spread') {
      numericLeaves(block.spread, out)
      continue
    }
    if (block.type === 'pair') {
      const { a, b, rows } = block.pair
      numericLeaves(block.pair, out)
      out.push(Math.abs(a.score - b.score))
      for (const r of rows) out.push(Math.abs(r.a.position - r.b.position))
      continue
    }
    if (block.type !== 'gap') continue
    numericLeaves(block.gap, out)
    const drivers = block.gap.drivers
    const top = [...drivers].sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution))
    if (top.length >= 2) out.push(Math.abs((top[0]?.contribution ?? 0) + (top[1]?.contribution ?? 0)))
    for (const d of drivers) out.push(Math.abs(d.contribution))
    out.push(Math.abs(block.gap.gap))
  }
  return out
}

const decimals = (text: string): number => (text.includes('.') ? (text.split('.')[1]?.length ?? 0) : 0)

/** Every number the prose prints that the post does not store, with where it appears. */
export function unbackedNumbers(post: PostFile): string[] {
  const stored = storedNumbers(post)
  const prose: Array<[string, string]> = [
    ['dek', post.dek],
    ['title', post.title],
    ...(post.lead ? ([['lead.figure', post.lead.figure], ['lead.caption', post.lead.caption]] as Array<[string, string]>) : []),
    ...(post.meaning ? ([['meaning', post.meaning]] as Array<[string, string]>) : []),
    ...post.blocks.flatMap((b, i): Array<[string, string]> =>
      b.type === 'gap' || b.type === 'pair'
        ? [[`blocks.${i}.why`, b.why]]
        : b.type === 'text' || b.type === 'heading'
          ? [[`blocks.${i}`, b.text]]
          : [],
    ),
  ]
  const problems: string[] = []
  for (const [where, text] of prose) {
    for (const m of text.match(NUMBER) ?? []) {
      const x = Number(m.replace(/,/g, ''))
      const d = decimals(m.replace(/,/g, ''))
      const ok = stored.some((v) => Math.abs(Number(Math.abs(v).toFixed(d)) - x) < 1e-9)
      if (!ok) problems.push(`${where}: ${m} is not a number the post stores`)
    }
  }
  return problems
}

/** Tags that name nothing in the registry. */
export function unknownTags(post: PostFile): string[] {
  return [
    ...post.tags.countries.filter((c) => !COUNTRY_ISO3.includes(c)).map((c) => `country ${c}`),
    ...post.tags.indicators.filter((i) => !INDICATORS_BY_ID[i]).map((i) => `indicator ${i}`),
  ]
}

/**
 * The short-post contract (D201). A post is a chart with a few sentences, not
 * an essay with charts. The charts already draw every row's share of a gap,
 * so the prose never walks the arithmetic again: it says what the numbers
 * mean. Posts dated from SHORT_FROM fail validation on these; older posts
 * warn until they are rewritten.
 */
export const SHORT_FROM = '2026-11-18'

export const WORD_LIMITS = { title: 12, dek: 30, why: 40, text: 45, total: 200, meaning: 60 } as const

/**
 * Words that turn a reading into advice to the subject. The meaning speaks to
 * every reader about what the case shows, and never tells a country what to
 * do (D130, D212).
 */
export const PRESCRIPTION = /\b(should|must|ought to|needs? to|has to|have to)\b/i

/** Phrases that restate a chart or pad a post. Each one has a chart that says it better. */
export const SLOP_PATTERNS: ReadonlyArray<[RegExp, string]> = [
  [/\bthis post\b/i, 'talks about the post instead of the data'],
  [
    /\b(?:adds?|takes?|wins?)(?: off| back)?\s+(?:another\s+)?[\d.]+(?:\s+more|\s+of the [\d.]+|\s+points)\b|\b(?:takes?|wins?) (?:off|back) [\d.]+|\bwhich (?:adds|takes) [\d.]+/i,
    'walks the bars the chart already draws',
  ],
  [/\brow by row\b/i, 'walks the waterfall arithmetic the chart already draws'],
  [/\bthe rest of the profile\b|\bsit(s)? within \S+ points\b/i, 'lists level capabilities the profile chart already shows'],
  [/\bleft out\b|\bdo not have usable evidence\b|\bhave usable evidence\b/i, 'explains coverage the profile chart already shows'],
  [/\b(notably|importantly|interestingly|it is worth|in short|overall|in summary)\b/i, 'filler'],
]

const words = (s: string): number => (s.match(/[\p{L}\p{N}][\p{L}\p{N}'.,%$-]*/gu) ?? []).length

/** Every way a post breaks the short-post contract. */
export function shapeProblems(post: PostFile): string[] {
  const out: string[] = []
  const prose: Array<[string, string, number]> = [
    ['title', post.title, WORD_LIMITS.title],
    ['dek', post.dek, WORD_LIMITS.dek],
  ]
  post.blocks.forEach((b, i) => {
    if (b.type === 'gap' || b.type === 'pair') prose.push([`blocks.${i}.why`, b.why, WORD_LIMITS.why])
    if (b.type === 'text') prose.push([`blocks.${i}`, b.text, WORD_LIMITS.text])
  })
  let total = 0
  for (const [where, text, limit] of prose) {
    const n = words(text)
    total += n
    if (n > limit) out.push(`${where}: ${n} words, the limit is ${limit}`)
    for (const [re, why] of SLOP_PATTERNS) {
      const m = text.match(re)
      if (m) out.push(`${where}: "${m[0]}" ${why}`)
    }
  }
  if (total > WORD_LIMITS.total) out.push(`${total} words of prose, the limit is ${WORD_LIMITS.total}`)
  /* The meaning has its own budget, outside the 200 words of the reading. */
  if (!post.meaning) out.push('no meaning: every post says what the case shows the rest of the world (D212)')
  else {
    const n = words(post.meaning)
    if (n > WORD_LIMITS.meaning) out.push(`meaning: ${n} words, the limit is ${WORD_LIMITS.meaning}`)
    const advice = post.meaning.match(PRESCRIPTION)
    if (advice) out.push(`meaning: "${advice[0]}" tells a country what to do (D130)`)
    for (const [re, why] of SLOP_PATTERNS) {
      const m = post.meaning.match(re)
      if (m) out.push(`meaning: "${m[0]}" ${why}`)
    }
  }
  const charts = new Set(['gap', 'pair', 'profile', 'spread'])
  const first = post.blocks[0]
  if (first && !charts.has(first.type)) out.push('the first block must be a chart, not prose')
  const texts = post.blocks.filter((b) => b.type === 'text').length
  if (texts > 1) out.push(`${texts} text blocks, at most one (the closing line)`)
  if (post.kind === 'country' && !post.blocks.some((b) => b.type === 'profile')) out.push('a country post opens on its profile chart')
  if (post.kind === 'capability' && !post.blocks.some((b) => b.type === 'spread')) out.push('a capability post opens on its spread chart')
  return out
}
