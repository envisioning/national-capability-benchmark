'use client'

import Link from 'next/link'
import { DIMENSIONS, countWord } from '@ncb/core'
import type { CellStatus, EconomyCoverage } from '@ncb/core'
import { DataTable, type Column } from '@/components/DataTable'
import { DIMENSION_ICON, Icon } from '@/components/Icon'
import { CHART_STROKE } from '@/components/chartTokens'
import { InfoRing } from '@/components/InfoRing'
import { Flag } from '@/components/ui'
import { dimensionLabel } from '@/lib/labels'
import { countryProfileHref } from '@/lib/links'

/**
 * Every economy against the nine capabilities: one row each, one cell per
 * capability. A filled dot is a published score, an open dot is a scored
 * country with too few rows in that capability, and an empty cell is an
 * economy outside the frame. The order is the one `buildCompleteness`
 * returns, scored first and then by size; any column sorts on request.
 * See D204.
 */

const people = (n: number | null): string => {
  if (n === null) return 'not listed'
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)} billion`
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)} million`
  return `${countWord(Math.round(n / 1e3))} thousand`
}

const STATUS_WORDS: Record<EconomyCoverage['status'], string> = {
  complete: 'all nine',
  partial: 'scored',
  eligible: 'not scored',
  small: 'under a million',
  unlisted: 'not listed',
}

export function CellMark({ cell }: { cell: CellStatus | null }) {
  if (cell === null) return <span className="sr-only">not measured</span>
  return (
    <>
      <span
        aria-hidden
        className={`inline-block h-2.5 w-2.5 rounded-full border-[var(--foreground)] ${cell === 'scored' ? 'bg-[var(--foreground)]' : ''}`}
        style={{ borderWidth: CHART_STROKE.data }}
      />
      <span className="sr-only">{cell === 'scored' ? 'scored' : 'too few rows'}</span>
    </>
  )
}

export function CompletenessTable({ economies, rowsScored }: { economies: EconomyCoverage[]; rowsScored: number }) {
  const columns: Array<Column<EconomyCoverage>> = [
    {
      key: 'country',
      label: 'Economy',
      sort: (e) => e.name,
      render: (e) => {
        const label = (
          <span className="inline-flex items-baseline gap-2 whitespace-nowrap">
            <Flag iso3={e.iso3} iso2={e.iso2} />
            <span>{e.name}</span>
          </span>
        )
        return e.inFrame ? (
          <Link href={countryProfileHref(e.iso3)} className="font-medium hover:underline">
            {label}
          </Link>
        ) : (
          <span className="text-[var(--muted)]">{label}</span>
        )
      },
    },
    {
      key: 'rows',
      label: 'Data',
      sort: (e) => e.rows,
      render: (e) => (
        <span className="inline-flex items-center gap-2 whitespace-nowrap tabular-nums">
          <InfoRing observed={e.rows} of={rowsScored} />
          <span className={e.rows === null ? 'text-[var(--muted)]' : ''}>
            {e.rows === null ? 'none held' : `${e.rows} of ${rowsScored} rows`}
          </span>
        </span>
      ),
    },
    ...DIMENSIONS.map((d, i) => {
      const label = dimensionLabel(d)
      return {
        key: d,
        label,
        head: (
          <span className="inline-flex flex-col items-center gap-1 text-[10px] leading-none">
            <Icon name={DIMENSION_ICON[d]} size={14} />
            {label}
          </span>
        ),
        sort: (e: EconomyCoverage) => (e.cells[i] === 'scored' ? 2 : e.cells[i] === 'floor' ? 1 : null),
        render: (e: EconomyCoverage) => (
          <span className="flex justify-center">
            <CellMark cell={e.cells[i] ?? null} />
          </span>
        ),
      }
    }),
    {
      key: 'scores',
      label: 'Scores',
      align: 'right',
      sort: (e) => e.scores,
      render: (e) =>
        e.inFrame ? (
          <span className="whitespace-nowrap tabular-nums">
            {e.scores} of {DIMENSIONS.length}
          </span>
        ) : (
          <span className="whitespace-nowrap text-[var(--muted)]">{STATUS_WORDS[e.status]}</span>
        ),
    },
    {
      key: 'people',
      label: 'People',
      align: 'right',
      sort: (e) => e.population,
      render: (e) => <span className="whitespace-nowrap tabular-nums text-[var(--muted)]">{people(e.population)}</span>,
    },
    {
      key: 'region',
      label: 'Region',
      sort: (e) => e.region,
      render: (e) => <span className="whitespace-nowrap text-[var(--muted)]">{e.region}</span>,
    },
  ]
  return <DataTable rows={economies} columns={columns} stickyFirst caption="Every economy against the nine capabilities" />
}
