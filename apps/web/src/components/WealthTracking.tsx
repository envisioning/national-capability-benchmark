import Link from 'next/link'
import { DIMENSION_ICON, Icon } from '@/components/Icon'
import { capabilityHref } from '@/lib/links'
import { Bar, BarRow, BarRows, ChartFrame, Track } from '@/components/chart/Kit'
import type { WealthReading } from '@/lib/wealth'
import { strengthText } from '@/lib/wealth'

/**
 * Nine capabilities against income, drawn on one axis.
 *
 * The thesis claims a country's ability to act can be read apart from its
 * wealth. This is the picture of how far that holds: each bar is how much of a
 * capability moves with GDP per head, and the line is the point past which the
 * project treats a dimension as an income proxy rather than a capability. Two
 * bars sit well left of it and two sit close to the right edge, which is the
 * whole argument and its main limit in one figure.
 *
 * The bar is a second encoding. The number is printed beside every row, so the
 * figure carries nothing that the text does not also say.
 */
export function WealthTracking({ reading }: { reading: WealthReading }) {
  const domain = [0, 1] as const
  return (
    <ChartFrame
      title="How closely each capability follows income"
      caption={`Correlation with log GDP per head, 0 to 1. From the line at ${reading.threshold.toFixed(1)}, a capability counts as tracking wealth, and its bar is faded.`}
    >
      <BarRows label="Capability correlation with GDP per capita">
        {reading.ranked.map((row) => (
          <BarRow
            key={row.dimension}
            label={
              <Link href={capabilityHref(row.dimension)} className="inline-flex items-center gap-2 hover:underline">
                <Icon name={DIMENSION_ICON[row.dimension]} size={14} className="text-[var(--muted)]" />
                {row.label}
              </Link>
            }
            detail={`${row.n} countries`}
          >
            <Track domain={domain} ticks={[reading.threshold]}>
              <Bar domain={domain} from={0} to={row.strength ?? 0} mark={row.tracksWealth ? 'quiet' : 'fill'} value={strengthText(row)} />
            </Track>
          </BarRow>
        ))}
      </BarRows>
    </ChartFrame>
  )
}
