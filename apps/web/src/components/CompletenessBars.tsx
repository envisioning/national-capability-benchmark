import type { Completeness, Share } from '@ncb/core'
import { formatCount } from '@ncb/core'
import { Bar, BarRow, BarRows, ChartFrame, Track } from '@/components/chart/Kit'

/**
 * How complete the benchmark is, as shares on one 0 to 100
 * scale. Each bar is the covered part, filled, so the empty track to its right
 * is what is missing. The share and its counts sit under each label, because a share without
 * its whole cannot be checked. See D204.
 */
/* The line ends where the whole does, so the share prints with the counts, not past the bar. */
const DOMAIN = [0, 100] as const

const pct = (s: Share): string => `${Math.round(s.share * 100)}%`

export function CompletenessBars({ completeness: c }: { completeness: Completeness }) {
  const billions = (n: number) => `${(n / 1e9).toFixed(2)} billion`
  const rows: { label: string; detail: string; share: Share }[] = [
    { label: 'People', detail: `${pct(c.population)}, ${billions(c.population.covered)} of ${billions(c.population.total)}`, share: c.population },
    { label: 'Economies of a million or more', detail: `${pct(c.eligible)}, ${c.eligible.covered} of ${c.eligible.total}`, share: c.eligible },
    { label: 'Every economy', detail: `${pct(c.countries)}, ${c.countries.covered} of ${c.countries.total}`, share: c.countries },
    { label: 'Rows the benchmark can measure', detail: `${pct(c.measurable)}, ${c.measurable.covered} of ${c.measurable.total}; the rest have no dataset for any country`, share: c.measurable },
    { label: 'Capability scores', detail: `${pct(c.scores)}, ${formatCount(c.scores.covered)} of ${formatCount(c.scores.total)}, nine per scored country`, share: c.scores },
  ]
  return (
    <ChartFrame
      title="How complete is the benchmark?"
      caption="Each bar is the share covered. The line ends at the whole."
    >
      <BarRows label="Completeness of the benchmark">
        {[...rows].sort((a, b) => b.share.share - a.share.share).map((row) => (
          <BarRow key={row.label} label={row.label} detail={row.detail}>
            <Track domain={DOMAIN} zero={0} ticks={[100]}>
              <Bar domain={DOMAIN} from={0} to={row.share.share * 100} mark="fill" />
            </Track>
          </BarRow>
        ))}
      </BarRows>
    </ChartFrame>
  )
}
