import Link from 'next/link'
import {
  COUNTRIES,
  DATASET_VERSION,
  INDICATORS,
  isDeclaredGap,
  buildIndicatorLanes,
  isScored,
} from '@ncb/core'
import { DotField } from '@/components/DotField'
import { FlagHistogram } from '@/components/FlagHistogram'
import { DIMENSION_ICON } from '@/components/Icon'
import { LaneField } from '@/components/LaneField'
import { CountryJump } from '@/components/views/CountryJump'
import { ExampleQuestions } from '@/components/EntryPoints'
import { PostCard } from '@/components/posts/PostViews'
import { Card, Empty, FrameNote, Headline, HeroTitle, Section } from '@/components/ui'
import { MISSING_DATA_HINT, loadDiagnostics, loadIndex, loadPosts } from '@/lib/data'
import {
  briefHref,
  changelogReleaseHref,
  compareBaseHref,
  countriesHref,
  countryProfileHref,
  decisionsHref,
  diagnosticsHref,
  exploreHref,
  limitsHref,
  methodHref,
  objectionsHref,
  lastingHref,
  postsHref,
  supportHref,
  thesisHref,
} from '@/lib/links'
import { toHistogramProfile, widestSpread } from '@/lib/profile'
import { readWealthTracking } from '@/lib/wealth'
import { readFactorTest } from '@/lib/factor'
import { readResidualStructure } from '@/lib/residual'
import { capitalize, countWord } from '@/lib/words'
import { groundQuestions } from '@/lib/entry'

export const dynamic = 'force-dynamic'

/** How many exception posts the front page shows: two rows of two. */
const EXCEPTION_POSTS = 4

/**
 * The hero's answer to its own question, read from how closely the shared
 * factor follows income (`FACTOR_INCOME_BANDS`), so the word moves when the
 * data does. See D208.
 */
const HERO_ANSWER: Record<'strong' | 'moderate' | 'weak', string> = {
  strong: 'So far, mostly no.',
  moderate: 'So far, partly.',
  weak: 'So far, yes.',
}

/**
 * Schema.org Dataset markup, so the benchmark is indexable by dataset search
 * engines. The production URL comes from Vercel's system env; locally the
 * block still renders and is harmless. See D37.
 */
function datasetJsonLd(data: { generatedAt: string; version?: string }): string {
  const domain = process.env.VERCEL_PROJECT_PRODUCTION_URL
  const json = {
    '@context': 'https://schema.org',
    '@type': 'Dataset',
    name: 'NCB, the National Capability Benchmark',
    description:
      'A prototype that measures what a country can do. Nine capability dimensions from public data, each with separate confidence.',
    ...(domain ? { url: `https://${domain}` } : {}),
    version: data.version,
    dateModified: data.generatedAt,
    license: 'https://creativecommons.org/licenses/by/4.0/',
    isBasedOn: 'https://data.worldbank.org',
    creator: {
      '@type': 'Organization',
      name: 'Envisioning',
      url: 'https://envisioning.com',
    },
  }
  return JSON.stringify(json).replace(/</g, '\\u003c')
}

/**
 * The home page is the benchmark, and the benchmark is comparative and
 * English. It does not change language with the browser: the project publishes
 * no second copy of itself, so there is nothing to switch to. A country layer
 * is reached from that country's pages. See D69.
 *
 * The page tells the story in four steps: the question and its current
 * answer with a way into any country, the exceptions to that answer, the
 * nine capabilities one at a time,
 * how much of them is income, then one card each for the findings, the
 * method and taking part. No section reprints a list that has a page of its
 * own. See D75, D190 and D208.
 */
export default async function Page() {
  const [data, diag, posts] = await Promise.all([loadIndex(), loadDiagnostics(), loadPosts()])
  /* The newest country posts: one exception each. */
  const exceptions = posts.filter((post) => post.kind === 'country').slice(0, EXCEPTION_POSTS)
  if (!data || data.countries.length === 0) return <Empty hint={MISSING_DATA_HINT} />

  const profiles = [...data.countries]
    .sort((a, b) => a.country.localeCompare(b.country))
    .map(toHistogramProfile)

  const wealth = diag ? readWealthTracking(diag) : null
  const factor = diag ? readFactorTest(diag) : null
  const residual = diag ? readResidualStructure(diag) : null
  const lanes = diag ? buildIndicatorLanes(diag) : null
  const questions = groundQuestions(data.countries, diag)
  const version = data.version ?? DATASET_VERSION
  const spread = widestSpread(profiles)
  const wired = INDICATORS.filter(isScored).length
  const gaps = INDICATORS.filter(isDeclaredGap).length


  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: datasetJsonLd(data) }} />
      {/* The site's one dark band above the footer. It spans the window and
          supplies its own container, the way envisioning.com draws a section, so
          the band reads as the page opening rather than as a card. It asks the
          question under test, states the current answer from the diagnostics,
          and hands the reader the one thing most arrive for: their country. See
          D75, D86 and D190. */}
      <div className="hero-band full-bleed -mt-12 mb-12 sm:-mt-16">
        <DotField id="hero-dots" />
        <div className="relative m-auto max-w-6xl px-6 py-12 sm:px-12 sm:py-16">
          <HeroTitle>Is a country&apos;s capability more than its wealth?</HeroTitle>
          <Headline>
            NCB scores {COUNTRIES.length} countries on nine capabilities from public data. Each
            release tests whether those scores tell you anything that income does not.
          </Headline>
          {factor?.solution.income ? (
            <p className="-mt-4 mb-8 max-w-3xl text-lg leading-relaxed">
              {HERO_ANSWER[factor.incomeBand ?? 'weak']} One shared factor carries {factor.sharePct} of the variation
              across {factor.solution.countries} countries and correlates{' '}
              {Math.abs(factor.solution.income.r).toFixed(2)} with income.{' '}
              {factor.incomeBand === 'weak'
                ? null
                : 'What is left are the exceptions: countries far above or below others of their income on one capability. '}
              <Link href={thesisHref} className="underline underline-offset-4">
                Read the result
              </Link>
            </p>
          ) : null}
          <div className="flex max-w-xl flex-wrap items-center gap-x-6 gap-y-3">
            <div className="min-w-64 grow">
              <CountryJump
                countries={profiles.map((p) => ({ code: p.iso3, name: p.country }))}
              />
            </div>
            <Link href={countriesHref} className="text-xs underline underline-offset-4">
              All {COUNTRIES.length} countries
            </Link>
            <Link href={compareBaseHref} className="text-xs underline underline-offset-4">
              Compare
            </Link>
          </div>
          <ExampleQuestions label="Questions to start from" questions={questions} />
        </div>
      </div>

      {exceptions.length > 0 ? (
        /* The exceptions are what the benchmark adds to an income table, and
           the posts are where each one is explained. They come straight after
           the answer they qualify. See D209. */
        <Section
          title="Where capability does not follow income"
          hint="Each finding takes one country that breaks from its income peers and names the numbers behind the gap."
        >
          <ul className="grid gap-6 md:grid-cols-2">
            {exceptions.map((post) => (
              <li key={post.slug}>
                <PostCard post={post} />
              </li>
            ))}
          </ul>
          <p className="mt-6 text-xs">
            <Link href={postsHref} className="underline underline-offset-4">
              Every finding
            </Link>
            <Link href={lastingHref} className="ml-6 underline underline-offset-4">
              Which exceptions last
            </Link>
          </p>
        </Section>
      ) : null}

      <Section
        title="One capability at a time"
        hint="Switch capability and watch the countries move. A country high on one can sit at the floor of the next, so there is no overall ranking."
      >
        <FlagHistogram profiles={profiles} />
        <FrameNote />
        {spread ? (
          <p className="mt-4 max-w-3xl text-xs leading-relaxed text-[var(--muted)]">
            The widest case today is{' '}
            <Link href={countryProfileHref(spread.iso3)} className="underline underline-offset-4">
              {spread.country}
            </Link>
            , at {spread.high.value.toFixed(1)} on {spread.high.label.toLowerCase()} and{' '}
            {spread.low.value.toFixed(1)} on {spread.low.label.toLowerCase()}. An average of the nine
            would erase that gap of {spread.range.toFixed(0)} points.
          </p>
        ) : null}
      </Section>

      {wealth ? (
        <Section
          title="How much of this is income?"
          hint="If a capability were only a country's income, this would be an income table. The test runs on every release."
        >
          <p className="max-w-3xl text-lg leading-relaxed">
            The nine capabilities correlate with GDP per head from{' '}
            {wealth.weakest?.strength?.toFixed(2)} on {wealth.weakest?.label.toLowerCase()} to{' '}
            {wealth.strongest?.strength?.toFixed(2)} on {wealth.strongest?.label.toLowerCase()}.{' '}
            {capitalize(countWord(wealth.separate.length))} of the nine come through the test and{' '}
            {countWord(wealth.tracking.length)} do not, which the project publishes as a known
            failure. {residual?.shortSentence ?? null}{' '}
            <Link href={diagnosticsHref} className="underline underline-offset-4">
              The diagnostics
            </Link>{' '}
            hold the full test.
          </p>
          {lanes ? (
            <Link
              href={exploreHref('measure')}
              aria-label="Every indicator by how closely it tracks income, drawn as lanes"
              className="mt-8 block rounded-xl transition-opacity hover:opacity-90"
            >
              <LaneField
                field={lanes}
                arrangement="measure"
                interactive={false}
                laneIcon={DIMENSION_ICON}
              />
            </Link>
          ) : null}
        </Section>
      ) : null}

      {/* The page closes on one card per remaining section: what the project
          has found, how to check it, and how to take part. Each is a sentence,
          a live number and its links. See D75 and D208. */}
      <div className="mb-16 grid gap-6 md:grid-cols-3">
        <Card>
          <h2 className="text-xl font-light leading-tight">Findings</h2>
          <p className="mt-3 text-xs leading-relaxed text-[var(--muted)]">
            The thesis states the claim and how far the data supports it.
          </p>
          <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs">
            <Link href={thesisHref} className="underline underline-offset-4">
              Thesis
            </Link>
            <Link href={postsHref} className="underline underline-offset-4">
              All findings
            </Link>
            <Link href={briefHref} className="underline underline-offset-4">
              Two-page brief
            </Link>
          </p>
        </Card>
        <Card>
          <h2 className="text-xl font-light leading-tight">Check the numbers</h2>
          <p className="mt-3 text-xs leading-relaxed text-[var(--muted)]">
            Dataset{' '}
            <Link href={changelogReleaseHref(version)} className="underline underline-offset-4">
              {version}
            </Link>
            , generated {data.generatedAt.slice(0, 10)}. {wired} indicators are scored, each with
            its source and year.
          </p>
          <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs">
            <Link href={methodHref} className="underline underline-offset-4">
              How a score is built
            </Link>
            <Link href={limitsHref} className="underline underline-offset-4">
              Where the data is wrong
            </Link>
            <Link href={decisionsHref} className="underline underline-offset-4">
              Every decision
            </Link>
          </p>
        </Card>
        <Card>
          <h2 className="text-xl font-light leading-tight">Take part</h2>
          <p className="mt-3 text-xs leading-relaxed text-[var(--muted)]">
            {gaps} indicators still have no dataset. If you know of one, or think a score misreads a
            country, tell us.
          </p>
          <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs">
            <Link href={supportHref} className="underline underline-offset-4">
              Ways to help
            </Link>
            <Link href={objectionsHref} className="underline underline-offset-4">
              Challenge a score
            </Link>
          </p>
        </Card>
      </div>
    </>
  )
}
