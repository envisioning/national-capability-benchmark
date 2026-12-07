import { dimensionLabel } from '@/lib/labels'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { COUNTRY_NAMES, DIMENSION_LABELS, INDICATORS_BY_ID } from '@ncb/core'
import type { Dimension, EvidenceRecord } from '@ncb/core'
import { DIMENSION_ICON, Icon } from '@/components/Icon'
import { CapabilityLink } from '@/components/CapabilityLink'
import {
  PatternLimits,
  PatternMechanism,
  PatternMeta,
  PatternMetrics,
} from '@/components/PatternCard'
import { Headline, PageTitle, Section } from '@/components/ui'
import { loadEvidence } from '@/lib/data'
import { NO_PATTERN_FILTERS, evidenceHref, indicatorHref, patternsHref } from '@/lib/links'

export const dynamic = 'force-dynamic'

async function findRecord(id: string): Promise<EvidenceRecord | null> {
  const records = await loadEvidence()
  return records.find((r) => r.id === id) ?? null
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const record = await findRecord(id)
  if (!record) return {}
  return {
    title: `${record.title}, NCB`,
    description: record.claim,
  }
}

export default async function PatternPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const record = await findRecord(id)
  if (!record) notFound()

  const records = await loadEvidence()
  const def = INDICATORS_BY_ID[record.indicatorId]
  const dimension = def?.dimension as Dimension | undefined
  const country = COUNTRY_NAMES[record.iso3] ?? record.iso3
  const sameCountry = records.filter((r) => r.iso3 === record.iso3 && r.id !== record.id)
  const sameIndicator = records.filter(
    (r) => r.indicatorId === record.indicatorId && r.iso3 !== record.iso3,
  )

  return (
    <>
      <p className="mb-6">
        <Link
          href={patternsHref()}
          className="inline-flex items-center gap-2 text-xs text-[var(--muted)] underline underline-offset-4"
        >
          <Icon name="arrow-left" size={13} />
          All deliveries
        </Link>
      </p>

      <PageTitle>{record.title}</PageTitle>
      <p className="-mt-2 mb-6 text-lg text-[var(--muted)]">
        {country}
        {dimension ? (
          <>
            {', '}
            <CapabilityLink dimension={dimension}>
              {dimensionLabel(dimension).toLowerCase()}
            </CapabilityLink>
          </>
        ) : null}
      </p>
      <Headline>{record.claim}</Headline>

      <div className="mb-6 max-w-3xl">
        <PatternMeta record={record} />
        <PatternMetrics record={record} />
        <PatternMechanism record={record} />
        <PatternLimits record={record} />
      </div>

      <p className="mb-12 max-w-3xl text-xs leading-relaxed text-[var(--muted)]">
        This record describes what {country} delivered. It is linked to{' '}
        <Link href={indicatorHref(record.indicatorId)} className="underline underline-offset-4">
          {def?.name ?? record.indicatorId}
        </Link>
        {' '}because no comparable dataset measures that capability. It does not affect the score or
        confidence.
      </p>

      {sameCountry.length > 0 ? (
        <Section
          title={`More from ${country}`}
          icon={<Icon name="flag" size={22} />}
          hint={`${sameCountry.length} other ${sameCountry.length === 1 ? 'delivery' : 'deliveries'} from this country.`}
        >
          <RelatedList records={sameCountry} />
          <p className="mt-4 text-xs">
            <Link
              href={patternsHref({ ...NO_PATTERN_FILTERS, iso3: record.iso3 })}
              className="underline underline-offset-4"
            >
              Every delivery from {country}
            </Link>
          </p>
        </Section>
      ) : null}

      {sameIndicator.length > 0 ? (
        <Section
          title="The same indicator elsewhere"
          icon={<Icon name={dimension ? DIMENSION_ICON[dimension] : 'layers'} size={22} />}
          hint={`${sameIndicator.length} ${sameIndicator.length === 1 ? 'delivery' : 'deliveries'} linked to ${def?.name ?? record.indicatorId} in other countries.`}
        >
          <RelatedList records={sameIndicator} />
          {dimension ? (
            <p className="mt-4 text-xs">
              <Link
                href={patternsHref({ ...NO_PATTERN_FILTERS, dimension })}
                className="underline underline-offset-4"
              >
                Every delivery under {dimensionLabel(dimension).toLowerCase()}
              </Link>
            </p>
          ) : null}
        </Section>
      ) : null}
    </>
  )
}

function RelatedList({ records }: { records: EvidenceRecord[] }) {
  return (
    <ul className="max-w-3xl space-y-4">
      {records.map((r) => (
        <li key={r.id} className="border-t border-[var(--rule)] pt-4">
          <p className="text-xs font-medium tracking-tight">
            <Link href={evidenceHref(r.id)} className="underline underline-offset-4">
              {r.title}
            </Link>
          </p>
          <p className="mt-1 text-lg leading-relaxed">{r.claim}</p>
        </li>
      ))}
    </ul>
  )
}
