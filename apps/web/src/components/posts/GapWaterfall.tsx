import { EN, indicatorName, unitName } from '@ncb/core'
import type { GapExplanation } from '@ncb/core'
import { Bar, BarRow, BarRows, ChartFrame, Track, fitDomain, signed } from '@/components/chart/Kit'
import { conditionValue } from '@/components/views/ConditionList'

/**
 * What a gap is made of: one bar per row of the score from a shared zero line,
 * as long as the points that row adds (filled) or takes away (open), largest
 * first. Each row prints its value in its own unit. The part no row accounts
 * for (the peers' median score is not the mean of their row medians) is a
 * sentence in the caption. Built from the chart kit (D203); supersedes the
 * walk D197 drew (D201).
 */

/** A row's value as a reader says it: "89 of 100", "2", "7.7 % of GDP". */
export function rowValue(value: number, unit: string): string {
  const v = conditionValue(value)
  if (/0-100$/.test(unit)) return `${v} of 100`
  if (unit === 'count') return v
  return `${v} ${unitName(EN, unit)}`
}

export function gapRest(gap: GapExplanation): number {
  return Math.round((gap.gap - gap.drivers.reduce((s, d) => s + d.contribution, 0)) * 10) / 10
}

export function GapWaterfall({ gap }: { gap: GapExplanation }) {
  const drivers = [...gap.drivers].sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution))
  const domain = fitDomain(drivers.map((d) => d.contribution))
  const rest = gapRest(gap)
  return (
    <ChartFrame
      title={`What the ${signed(gap.gap)} points are made of`}
      caption={`Points each row adds to the gap or takes from it.${Math.abs(rest) >= 0.1 ? ` The other ${signed(rest)} come from how the peers' median is taken.` : ''}`}
    >
      <BarRows label="Each row's share of the gap">
        {drivers.map((d) => (
          <BarRow
            key={d.indicatorId}
            label={indicatorName(EN, d.indicatorId)}
            detail={d.value === null ? undefined : `${rowValue(d.value, d.unit)}${d.year ? `, ${d.year}` : ''}`}
          >
            <Track domain={domain} zero={0}>
              <Bar domain={domain} from={0} to={d.contribution} mark={d.contribution >= 0 ? 'fill' : 'open'} value={signed(d.contribution)} />
            </Track>
          </BarRow>
        ))}
      </BarRows>
    </ChartFrame>
  )
}
