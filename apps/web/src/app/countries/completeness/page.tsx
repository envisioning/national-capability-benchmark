import Link from 'next/link'
import type { Metadata } from 'next'
import { buildCompleteness } from '@ncb/core'
import { CompletenessBars } from '@/components/CompletenessBars'
import { InfoRing } from '@/components/InfoRing'
import { CellMark, CompletenessTable } from '@/components/views/CompletenessTable'
import { DefineLink, Empty, Headline, Meta, PageTitle, Section } from '@/components/ui'
import { MISSING_DATA_HINT, loadIndex, loadWorld } from '@/lib/data'
import { decisionHref } from '@/lib/links'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Completeness, NCB',
  description:
    'Every economy in the world, scored or not, and the share of countries, people and capability scores the benchmark covers.',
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

      <Section title="How complete is it?">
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

      <Section
        title="Every economy against the nine capabilities"
        hint="Scored countries first, then by size. Any column sorts."
      >
        <p className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[var(--muted)]">
          <span className="inline-flex items-center gap-2">
            <CellMark cell="scored" /> score published
          </span>
          <span className="inline-flex items-center gap-2">
            <CellMark cell="floor" /> too few rows to score
          </span>
          <span>Empty: not in the benchmark</span>
          <span className="inline-flex items-center gap-2">
            <InfoRing observed={Math.round(c.rowsScored / 2)} of={c.rowsScored} /> data rows held, of the {c.rowsScored} the
            benchmark can measure
          </span>
        </p>
        <CompletenessTable economies={c.economies} rowsScored={c.rowsScored} />
      </Section>

      {c.missingFromWorld.length > 0 ? (
        <p className="text-xs text-[var(--muted)]">Scored but missing from the world list: {c.missingFromWorld.join(', ')}</p>
      ) : null}
    </>
  )
}
