'use client'

import Link from 'next/link'
import type { LastingCase } from '@ncb/core'
import { signed } from '@/components/chart/Kit'
import { DataTable, type Column } from '@/components/DataTable'
import { CountryLabel } from '@/components/ui'
import { dimensionLabel } from '@/lib/labels'
import { countryMapDimensionHref, postHref } from '@/lib/links'

/** The lasting exceptions, one row each, with the gap at each date. `written` maps a case to its finding. See D214. */
export function LastingTable({ cases, written }: { cases: LastingCase[]; written: Record<string, string> }) {
  const years = [...(cases[0]?.years ?? [])].sort((a, b) => a.year - b.year).map((y) => y.year)
  const gapIn = (c: LastingCase, year: number) => c.years.find((y) => y.year === year)?.gap ?? null
  const columns: Array<Column<LastingCase>> = [
    {
      key: 'country',
      label: 'Country',
      sort: (c) => c.country,
      render: (c) => (
        <Link href={countryMapDimensionHref(c.iso3, c.dimension)} className="font-medium hover:underline">
          <CountryLabel iso3={c.iso3} name={c.country} />
        </Link>
      ),
    },
    { key: 'dimension', label: 'Capability', sort: (c) => dimensionLabel(c.dimension), render: (c) => dimensionLabel(c.dimension) },
    ...years.map((year) => ({
      key: String(year),
      label: String(year),
      align: 'right' as const,
      sort: (c: LastingCase) => gapIn(c, year),
      render: (c: LastingCase) => <span className="tabular-nums">{signed(gapIn(c, year) ?? 0)}</span>,
    })),
    {
      key: 'gap',
      label: 'Now',
      align: 'right',
      sort: (c) => c.gap,
      render: (c) => <span className="font-semibold tabular-nums">{signed(c.gap)}</span>,
    },
    {
      key: 'finding',
      label: 'Finding',
      render: (c) => {
        const slug = written[`${c.iso3}|${c.dimension}`]
        return slug ? (
          <Link href={postHref(slug)} className="underline underline-offset-4">
            Read it
          </Link>
        ) : null
      },
    },
  ]
  return <DataTable rows={cases} columns={columns} caption="Points ahead of or behind countries with similar income" />
}
