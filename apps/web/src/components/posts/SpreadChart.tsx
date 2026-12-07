import { COUNTRY_NAMES } from '@ncb/core'
import type { Spread } from '@ncb/core'
import { CHART_INK, CHART_STROKE } from '@/components/chartTokens'
import { dimensionLabel } from '@/lib/labels'

/**
 * One capability against income for every scored country: income per person
 * on a log scale across, the score up. The countries the post explains are
 * filled and named; every other country is a hollow dot. It is a relation,
 * not a distribution, so it is no second field chart (D67). Every number
 * comes from the post. See D201.
 */

const W = 960
const H = 420
const PAD = { l: 44, r: 16, t: 16, b: 40 }
/** In-chart text, in chart units (D103 leaves text sizes to each chart). */
const TEXT = 13

const money = (n: number): string => (n >= 1000 ? `$${Math.round(n / 1000)}k` : `$${n}`)

export function SpreadChart({ spread, cases = [] }: { spread: Spread; cases?: string[] }) {
  const incomes = spread.points.map((p) => Math.log10(p.income))
  const lo = Math.floor(Math.min(...incomes) * 2) / 2
  const hi = Math.ceil(Math.max(...incomes) * 2) / 2
  const x = (income: number) => PAD.l + ((Math.log10(income) - lo) / (hi - lo)) * (W - PAD.l - PAD.r)
  const y = (score: number) => PAD.t + (1 - score / 100) * (H - PAD.t - PAD.b)
  const ticks: number[] = []
  for (let e = Math.ceil(lo); e <= Math.floor(hi); e++) ticks.push(10 ** e)
  const marked = spread.points.filter((p) => cases.includes(p.iso3))
  return (
    <figure className="max-w-4xl">
      <p className="mb-4 text-xs font-medium">
        How closely {dimensionLabel(spread.dimension)} follows income per person
      </p>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full text-[var(--foreground)]"
        role="img"
        aria-label={`${dimensionLabel(spread.dimension)} score against income per person for ${spread.points.length} countries`}
      >
        {[0, 50, 100].map((s) => (
          <g key={s}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(s)} y2={y(s)} stroke="currentColor" strokeOpacity={CHART_INK.grid} strokeWidth={CHART_STROKE.hair} />
            <text x={PAD.l - 8} y={y(s) + 4} textAnchor="end" fontSize={TEXT} fill="currentColor" fillOpacity={CHART_INK.label}>
              {s}
            </text>
          </g>
        ))}
        {ticks.map((t) => (
          <text key={t} x={x(t)} y={H - PAD.b + 22} textAnchor="middle" fontSize={TEXT} fill="currentColor" fillOpacity={CHART_INK.label}>
            {money(t)}
          </text>
        ))}
        {spread.points
          .filter((p) => !cases.includes(p.iso3))
          .map((p) => (
            <circle key={p.iso3} cx={x(p.income)} cy={y(p.score)} r={4} fill="none" stroke="currentColor" strokeOpacity={CHART_INK.emphasis} strokeWidth={CHART_STROKE.mark} />
          ))}
        {marked.map((p) => (
          <g key={p.iso3}>
            <circle cx={x(p.income)} cy={y(p.score)} r={6} fill="currentColor" />
            <text x={x(p.income) + 10} y={y(p.score) + 4} fontSize={TEXT} fontWeight={600} fill="currentColor">
              {COUNTRY_NAMES[p.iso3] ?? p.iso3}
            </text>
          </g>
        ))}
      </svg>
      <figcaption className="mt-3 text-xs text-[var(--muted)]">
        Each dot is a country: income per person across, on a log scale, and its {dimensionLabel(spread.dimension).toLowerCase()} score up. The
        correlation is {spread.r.toFixed(2)} across {spread.points.length} countries. The filled dots are the countries below.
      </figcaption>
    </figure>
  )
}
