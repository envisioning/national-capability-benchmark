import { COUNTRY_NAMES, EN, indicatorName } from '@ncb/core'
import type { Pair } from '@ncb/core'
import { CountryLabel } from '@/components/ui'
import { BarRow, BarRows, ChartFrame, Dot, Track, at } from '@/components/chart/Kit'
import { CHART_INK, CHART_STROKE } from '@/components/chartTokens'
import { rowValue } from '@/components/posts/GapWaterfall'
import { dimensionLabel } from '@/lib/labels'

/**
 * The subject beside its twin: two countries with about the same income, far
 * apart on one capability. Each row is the 0 to 100 scale with both
 * countries on it, the subject filled and the twin open, the same pair of
 * marks the waterfall uses for adding and taking away. The rows run widest
 * difference first, so the rows that separate them come first. Every number
 * comes from the post. See D200; built from the chart kit, D203.
 */

const name = (iso3: string): string => COUNTRY_NAMES[iso3] ?? iso3
const dollars = (v: number | null): string => (v === null ? 'no income figure' : `$${Math.round(v).toLocaleString('en-US')} a head`)
const DOMAIN = [0, 100] as const

export function PairRows({ pair }: { pair: Pair }) {
  const { a, b } = pair
  const value = (v: number | null, unit: string): string => (v === null ? 'no value' : rowValue(v, unit))
  return (
    <ChartFrame
      caption="Each row is one part of the score on the 0 to 100 scale, higher always better."
    >
      <div className="mb-4 grid gap-3 sm:grid-cols-2">
        {[a, b].map((side, i) => (
          <div key={side.iso3} className="flex items-start gap-3">
            <span className="relative mt-1 block h-5 w-5 shrink-0">
              <Dot domain={DOMAIN} value={50} mark={i === 0 ? 'fill' : 'open'} />
            </span>
            <div>
              <p className="text-lg font-medium">
                <CountryLabel iso3={side.iso3} name={name(side.iso3)} />
              </p>
              <p className="text-xs text-[var(--muted)]">
                {dimensionLabel(pair.dimension)} {side.score.toFixed(1)} · {dollars(side.gdpPerCapita)}
              </p>
            </div>
          </div>
        ))}
      </div>
      <BarRows label={`${name(a.iso3)} and ${name(b.iso3)} on each row of ${dimensionLabel(pair.dimension).toLowerCase()}`}>
        {pair.rows.map((r) => (
          <BarRow
            key={r.indicatorId}
            label={indicatorName(EN, r.indicatorId)}
            detail={`${value(r.a.value, r.unit)} against ${value(r.b.value, r.unit)}`}
          >
            <Track domain={DOMAIN}>
              <span
                aria-hidden
                className="absolute top-1/2 -translate-y-1/2 bg-[var(--foreground)]"
                style={{
                  left: `${at(Math.min(r.a.position, r.b.position), DOMAIN)}%`,
                  width: `${Math.abs(r.a.position - r.b.position)}%`,
                  height: CHART_STROKE.data,
                  opacity: CHART_INK.emphasis,
                }}
              />
              <Dot domain={DOMAIN} value={r.b.position} mark="open" />
              <Dot domain={DOMAIN} value={r.a.position} mark="fill" />
            </Track>
          </BarRow>
        ))}
      </BarRows>
    </ChartFrame>
  )
}
