import { COUNTRY_NAMES, EN, indicatorName, unitName } from '@ncb/core'
import type { Pair } from '@ncb/core'
import { CountryLabel } from '@/components/ui'
import { BarRow, BarRows, ChartFrame, Dot, Track, at } from '@/components/chart/Kit'
import { CHART_INK, CHART_STROKE } from '@/components/chartTokens'
import { conditionValue } from '@/components/views/ConditionList'
import { dimensionLabel } from '@/lib/labels'

/**
 * The subject beside its twin: two countries with about the same income, far
 * apart on one capability. Each row is the 0 to 100 scale with both
 * countries on it, the subject filled and the twin open, the same pair of
 * marks the waterfall uses for adding and taking away. The rows run widest
 * difference first, so the rows that separate them come first. Each dot
 * prints its value in the row's unit, the subject's above the line and the
 * twin's below, so the two never collide, and the ends of the line print what
 * 0 and 100 stand for in that unit where the post stores them. Every number
 * comes from the post. See D200 and D212; built from the chart kit, D203.
 */

const name = (iso3: string): string => COUNTRY_NAMES[iso3] ?? iso3
const dollars = (v: number | null): string => (v === null ? 'no income figure' : `$${Math.round(v).toLocaleString('en-US')} a head`)
const DOMAIN = [0, 100] as const

/** Keep a dot's label inside the line near either end. */
const anchor = (position: number): string =>
  position < 8 ? '' : position > 92 ? '-translate-x-full' : '-translate-x-1/2'

/** A row's value as a short label: the number alone, the unit sits under the row name. */
const short = (v: number | null): string => (v === null ? 'no value' : conditionValue(v))

/** What one end of a row stands for: its value, or that value and beyond. */
const endLabel = (end: { value: number; beyond: boolean }, atHigh: boolean, rising: boolean): string => {
  /* An end several countries share holds that value or further out. Which way
     "further" runs depends on whether a higher value scores higher. */
  if (!end.beyond) return conditionValue(end.value)
  const further = atHigh === rising ? '≥' : '≤'
  return `${further} ${conditionValue(end.value)}`
}

/** A unit as the row's subtitle: "% of GDP", "index", or nothing for a 0 to 100 score. */
const unitLabel = (unit: string): string => (/0-100$/.test(unit) ? 'out of 100' : unit === 'count' ? 'count' : unitName(EN, unit))

export function PairRows({ pair }: { pair: Pair }) {
  const { a, b } = pair
  return (
    <ChartFrame
      caption="Each row is one part of the score. A line runs from the value that scores 0 to the value that scores 100 across every country, and further right always scores higher."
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
        {pair.rows.map((r) => {
          /* Higher value, higher position: true unless the row is lower-is-better. */
          const rising =
            r.a.value === null || r.b.value === null || r.a.value === r.b.value
              ? true
              : (r.a.value > r.b.value) === (r.a.position > r.b.position)
          return (
            <BarRow key={r.indicatorId} label={indicatorName(EN, r.indicatorId)} detail={unitLabel(r.unit)}>
              <span className="flex items-center gap-2 py-4">
                <span className="w-12 shrink-0 text-right tabular-nums text-[var(--muted)]">
                  {r.ends ? endLabel(r.ends.zero, false, rising) : null}
                </span>
                <span className="relative min-w-0 flex-1">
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
                    <span
                      className={`absolute bottom-full mb-0.5 ${anchor(r.a.position)} whitespace-nowrap font-medium tabular-nums`}
                      style={{ left: `${at(r.a.position, DOMAIN)}%` }}
                    >
                      {short(r.a.value)}
                    </span>
                    <span
                      className={`absolute top-full mt-0.5 ${anchor(r.b.position)} whitespace-nowrap tabular-nums text-[var(--muted)]`}
                      style={{ left: `${at(r.b.position, DOMAIN)}%` }}
                    >
                      {short(r.b.value)}
                    </span>
                  </Track>
                </span>
                <span className="w-12 shrink-0 tabular-nums text-[var(--muted)]">
                  {r.ends ? endLabel(r.ends.hundred, true, rising) : null}
                </span>
              </span>
            </BarRow>
          )
        })}
      </BarRows>
    </ChartFrame>
  )
}
