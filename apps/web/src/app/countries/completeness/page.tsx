import Link from 'next/link'
import type { Metadata } from 'next'
import { DIMENSIONS, buildCompleteness } from '@ncb/core'
import type { CoverageStatus, EconomyCoverage } from '@ncb/core'
import { CompletenessBars } from '@/components/CompletenessBars'
import { DefineLink, Empty, Flag, Headline, Meta, PageTitle, Section } from '@/components/ui'
import { MISSING_DATA_HINT, loadIndex, loadWorld } from '@/lib/data'
import { countryProfileHref, decisionHref } from '@/lib/links'
import { capitalize, countWord } from '@/lib/words'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Completeness, NCB',
  description:
    'Every economy in the world, scored or not, and the share of countries, people and capability scores the benchmark covers.',
}

/** What each status reads as beside a name. Scored countries print their own count. */
const STATUS_WORDS: Record<CoverageStatus, string> = {
  complete: 'all nine',
  partial: 'scored',
  eligible: 'not scored',
  small: 'under a million people',
  unlisted: 'not listed by the World Bank',
}

const people = (n: number | null): string => {
  if (n === null) return 'population not listed'
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)} billion people`
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)} million people`
  return `${Math.round(n / 1e3)} thousand people`
}

const statusText = (e: EconomyCoverage): string =>
  e.inFrame ? `${e.scores} of ${DIMENSIONS.length} capabilities` : STATUS_WORDS[e.status]

function EconomyName({ e }: { e: EconomyCoverage }) {
  const label = (
    <span className="inline-flex items-baseline gap-2">
      <Flag iso3={e.iso3} iso2={e.iso2} />
      <span>{e.name}</span>
    </span>
  )
  return e.inFrame ? (
    <Link href={countryProfileHref(e.iso3)} className="hover:underline">
      {label}
    </Link>
  ) : (
    label
  )
}

function EconomyList({ economies, detail }: { economies: EconomyCoverage[]; detail: (e: EconomyCoverage) => string }) {
  return (
    <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
      {economies.map((e) => (
        <li key={e.iso3} className="border-t border-[var(--rule)] pt-2 text-xs">
          <span className={`block font-medium ${e.inFrame ? '' : 'text-[var(--muted)]'}`}>
            <EconomyName e={e} />
          </span>
          <span className="block text-[var(--muted)]">{detail(e)}</span>
        </li>
      ))}
    </ul>
  )
}

/**
 * Every economy in the world, read against the frame. The registry, the
 * scored index and the world file are joined by `buildCompleteness` at
 * request time, so a frame change or a release moves this page without a
 * step of its own. See D204.
 */
export default async function CompletenessPage() {
  const [world, index] = await Promise.all([loadWorld(), loadIndex()])
  if (!world || !index) return <Empty hint={MISSING_DATA_HINT} />
  const c = buildCompleteness(world, index.countries)
  const eligible = c.economies.filter((e) => e.status === 'eligible')
  const partial = c.economies.filter((e) => e.status === 'partial')

  return (
    <>
      <PageTitle>How much of the world is scored</PageTitle>
      <Headline>
        The benchmark scores {c.countries.covered} of the world&apos;s {c.countries.total} economies.
        They are home to {Math.round(c.population.share * 100)}% of its people.
      </Headline>
      <p className="mb-10 flex flex-wrap gap-2">
        <Meta icon="calendar">World list {world.generatedAt.slice(0, 10)}</Meta>
        {index.version ? <Meta>Dataset {index.version}</Meta> : null}
      </p>

      <Section title="Four ways to count it">
        <CompletenessBars completeness={c} />
        <p className="mt-6 max-w-3xl text-lg leading-relaxed">
          An economy joins when it has a million people and enough data to score all nine
          capabilities. Each one added restates every score, so the frame grows in announced
          releases. <DefineLink term="Completeness">What each share counts</DefineLink>, and{' '}
          <Link href={decisionHref('D153')} className="underline underline-offset-4">
            the entry rule
          </Link>
          .
        </p>
      </Section>

      {eligible.length > 0 ? (
        <Section
          title={`${eligible.length} large economies are not scored yet`}
          hint="Each has a million people or more and too little data to score all nine capabilities. Largest first."
        >
          <EconomyList economies={eligible} detail={(e) => people(e.population)} />
        </Section>
      ) : null}

      {partial.length > 0 ? (
        <Section
          title={`${capitalize(countWord(partial.length))} scored countries miss a capability`}
          hint="They publish fewer than nine scores, because a capability with too few rows publishes none."
        >
          <EconomyList economies={partial} detail={statusText} />
        </Section>
      ) : null}

      <Section title="Every economy, by region" hint="Scored first, then by size.">
        <div className="space-y-12">
          {c.regions.map((r) => (
            <div key={r.region}>
              <h3 className="mb-4 text-xl font-medium tracking-tight">
                {r.region}{' '}
                <span className="text-xs font-normal text-[var(--muted)]">
                  {r.inFrame} of {r.economies.length} scored
                </span>
              </h3>
              <EconomyList economies={r.economies} detail={statusText} />
            </div>
          ))}
        </div>
      </Section>

      {c.missingFromWorld.length > 0 ? (
        <p className="text-xs text-[var(--muted)]">Scored but missing from the world list: {c.missingFromWorld.join(', ')}</p>
      ) : null}
    </>
  )
}
