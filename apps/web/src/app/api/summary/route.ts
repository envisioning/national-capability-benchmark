import { NextResponse } from 'next/server'
import {
  APP_VERSION,
  buildCompleteness,
  DIMENSIONS,
  DIMENSION_LABELS,
  DIMENSION_QUESTIONS,
  INDICATORS,
  factorIncomeBand,
  headlineFactor,
  isScored,
  readResidualStructure,
} from '@ncb/core'
import { loadDiagnostics, loadIndex, loadLasting, loadPosts, loadWorld } from '@/lib/data'
import { absoluteHref, postHref } from '@/lib/links'

/**
 * The benchmark in one small document, for pages outside this site that
 * describe it (envisioning.com/capability/national first).
 *
 * Those pages used to copy the country count, the source list and the
 * dimension questions by hand, and the copies went stale within weeks. This
 * route is what they read instead. Every field is computed from the release
 * files, and the two claim sentences are the same ones /thesis prints, so a
 * page that quotes them cannot keep a verdict the data has dropped.
 */
export async function GET() {
  const [index, diag, world, posts, lasting] = await Promise.all([
    loadIndex(),
    loadDiagnostics(),
    loadWorld(),
    loadPosts(),
    loadLasting(),
  ])
  if (!index) return NextResponse.json({ error: 'no scored output' }, { status: 404 })

  const publishers = [
    ...new Set(INDICATORS.filter(isScored).map((def) => def.source.publisher)),
  ].sort((a, b) => a.localeCompare(b))

  const factor = diag?.factorStructure ? headlineFactor(diag.factorStructure) : null
  const residual = diag ? readResidualStructure(diag) : null
  const completeness = world ? buildCompleteness(world, index.countries) : null
  const newest = posts[0] ?? null
  const band = factorIncomeBand(factor?.solution.income?.r ?? null)

  return NextResponse.json(
    {
      datasetVersion: index.version ?? null,
      appVersion: APP_VERSION,
      generatedAt: index.generatedAt,
      countries: index.countries.length,
      dimensions: DIMENSIONS.map((id) => ({
        id,
        label: DIMENSION_LABELS[id],
        question: DIMENSION_QUESTIONS[id],
      })),
      indicators: {
        scored: INDICATORS.filter(isScored).length,
        registered: INDICATORS.length,
      },
      /** Every registered indicator by id, name and capability, so a page that cites one can name it. */
      indicatorList: INDICATORS.map((def) => ({
        id: def.id,
        name: def.name,
        dimension: def.dimension,
        scored: isScored(def),
      })),
      publishers,
      /** How much of the world is scored, as covered, total and share. Null without the world file. See D204. */
      completeness: completeness
        ? {
            economies: completeness.countries,
            economiesOfAMillion: completeness.eligible,
            population: completeness.population,
            scores: completeness.scores,
            /** Scored rows over every row the model asks, gaps included. The same for every country. See D206. */
            rowsMeasurable: completeness.measurable,
            worldListedAt: completeness.worldGeneratedAt,
          }
        : null,
      /** The published findings: how many, and the newest. */
      findings: {
        count: posts.length,
        latest: newest ? { title: newest.title, url: absoluteHref(postHref(newest.slug)), date: newest.date } : null,
      },
      /** How many exceptions to income hold up five and ten years back. See D214. */
      exceptions: lasting?.summary ?? null,
      claim: {
        /** Strong claim: capability is separate from wealth. From the shared factor (D137). */
        strong:
          band === 'strong' ? 'fails' : band === 'moderate' ? 'partly' : band === 'weak' ? 'holds' : null,
        /** Weaker claim: same income, different shapes. The D138 reading. */
        weak: residual?.rs.weakClaim ?? null,
        strongSentence: residual?.strongClaimSentence ?? null,
        weakSentence: residual?.weakClaimSentence ?? null,
        countries: factor?.solution.countries ?? null,
        sharedFactorShare: factor?.solution.firstFactorShare ?? null,
        incomeR: factor?.solution.income?.r ?? null,
      },
    },
    { headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=86400' } },
  )
}
