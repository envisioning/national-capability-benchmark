import Link from 'next/link'
import type { Metadata } from 'next'
import { dimensionLabel } from '@/lib/labels'
import { Bar, BarRow, BarRows, ChartFrame, Track, fitDomain } from '@/components/chart/Kit'
import { Empty, Headline, Meta, PageTitle, Section } from '@/components/ui'
import { LastingTable } from '@/components/views/LastingTable'
import { MISSING_DATA_HINT, loadLasting, loadPosts } from '@/lib/data'
import { decisionHref } from '@/lib/links'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Which exceptions last, NCB',
  description:
    'Countries that were already far from their income peers five and ten years ago, on one capability, and still are.',
}

const pct = (share: number): string => `${Math.round(share * 100)}%`

/** Every exception that passes the row test and the time test, and how the rest fell away. See D214. */
export default async function LastingPage() {
  const [file, posts] = await Promise.all([loadLasting(), loadPosts()])
  if (!file) return <Empty hint={MISSING_DATA_HINT} />
  const { summary: s, params, cases } = file
  const { heldShare, chanceShare } = s
  if (heldShare === null || chanceShare === null) return <Empty hint={MISSING_DATA_HINT} />
  const lasting = cases.filter((c) => c.reading === 'lasting')
  const written: Record<string, string> = {}
  /* Posts are newest first, so the oldest is written first and the newest wins. */
  for (const post of [...posts].reverse()) {
    for (const block of post.blocks) if (block.type === 'gap') written[`${block.gap.iso3}|${block.gap.dimension}`] = post.slug
  }
  const count = new Map<string, number>()
  for (const c of cases) count.set(dimensionLabel(c.dimension), (count.get(dimensionLabel(c.dimension)) ?? 0) + (c.reading === 'lasting' ? 1 : 0))
  const ranked = [...count.entries()].sort((a, b) => b[1] - a[1])
  const [first, second] = ranked
  const none = ranked.filter(([, n]) => n === 0).map(([label]) => label).sort()
  const readings = [
    { label: 'Lasting', detail: 'There 5 and 10 years ago', n: s.lasting, mark: 'fill' as const },
    { label: 'One indicator', detail: 'Closes when one is left out', n: s.oneRow, mark: 'quiet' as const },
    { label: 'Cannot be checked', detail: 'Too little older data', n: s.unread, mark: 'quiet' as const },
    { label: 'Recent', detail: 'Not there 5 or 10 years ago', n: s.recent, mark: 'quiet' as const },
  ]
  const domain = fitDomain(readings.map((r) => r.n))
  const shares = [
    { label: 'What we found', n: heldShare, mark: 'fill' as const },
    { label: 'Expected by luck', n: chanceShare, mark: 'quiet' as const },
  ]
  return (
    <>
      <PageTitle>Which exceptions last</PageTitle>
      <Headline>
        {s.lasting} times, a country far from its income peers today was just as clearly apart five and ten years ago.
      </Headline>
      <p className="mb-10 flex flex-wrap gap-2">
        <Meta>Dataset {file.datasetVersion}</Meta>
      </p>

      <Section title="Is it more than luck?">
        <ChartFrame
          title="Exceptions that were already there five and ten years ago"
          caption={`Of the ${s.timeTested} exceptions with enough older data. Luck is the same test run on other countries' past.`}
        >
          <BarRows label="Share of exceptions that held, against luck">
            {shares.map((r) => (
              <BarRow key={r.label} label={r.label} strong={r.mark === 'fill'}>
                <Track domain={[0, 1.15]} end={1} zero={0}>
                  <Bar domain={[0, 1.15]} from={0} to={r.n} mark={r.mark} value={pct(r.n)} strong={r.mark === 'fill'} />
                </Track>
              </BarRow>
            ))}
          </BarRows>
        </ChartFrame>
      </Section>

      <Section title={`What happens to all ${s.cases} exceptions`}>
        <ChartFrame
          caption={`An exception is a country at least ${params.gapFloor} points from the median of the ${params.peers} countries nearest in income.`}
        >
          <BarRows label="Exceptions by reading">
            {readings.map((r) => (
              <BarRow key={r.label} label={r.label} detail={r.detail} strong={r.mark === 'fill'}>
                <Track domain={domain} zero={0}>
                  <Bar domain={domain} from={0} to={r.n} mark={r.mark} value={String(r.n)} strong={r.mark === 'fill'} />
                </Track>
              </BarRow>
            ))}
          </BarRows>
        </ChartFrame>
      </Section>

      <Section title="The exceptions that last">
        <LastingTable cases={lasting} written={written} />
        <p className="mt-6 max-w-3xl text-lg leading-relaxed">
          {first && second
            ? `${first[0]} and ${second[0]} hold ${first[1] + second[1]} of the ${s.lasting}. `
            : null}
          {none.length > 0 ? `${none.join(' and ')} ${none.length > 1 ? 'have' : 'has'} none yet. ` : null}
          A gap that lasts still says nothing about its cause.{' '}
          <Link href={decisionHref('D214')} className="underline underline-offset-4">
            How this is tested
          </Link>
        </p>
      </Section>
    </>
  )
}
