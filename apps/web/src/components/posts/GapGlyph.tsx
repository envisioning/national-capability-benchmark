import type { GapExplanation, PostFile } from '@ncb/core'
import { Flag } from '@/components/ui'
import { dimensionLabel } from '@/lib/labels'
import { Bar, BarRow, BarRows, Track, signed } from '@/components/chart/Kit'

/**
 * A post's widest gaps, drawn small for its card in the list. Each row is the
 * 0 to 100 scale with the peers' median as a tick and the gap as a bar from it
 * to the country's score: filled when the country is above, open when below,
 * the same marks the waterfall uses. It shows a gap, not a distribution, so it
 * is no second field chart (D67). Every number comes from the post. See D199.
 */

/** How many gaps a card draws. */
export const GLYPH_ROWS = 3

/** The post's widest gaps, widest first. */
export function widestGaps(post: PostFile, count = GLYPH_ROWS): GapExplanation[] {
  return post.blocks
    .flatMap((b) => (b.type === 'gap' ? [b.gap] : []))
    .sort((a, b) => Math.abs(b.gap) - Math.abs(a.gap))
    .slice(0, count)
}

export function GapGlyph({ post }: { post: PostFile }) {
  const gaps = widestGaps(post)
  if (gaps.length === 0) return null
  const domain = [0, 100] as const
  return (
    <BarRows label="The post's widest gaps against income peers">
      {gaps.map((g) => (
        <BarRow
          key={`${g.iso3}-${g.dimension}`}
          label={
            <span className="flex min-w-0 items-baseline gap-1">
              <Flag iso3={g.iso3} />
              <span className="truncate">{dimensionLabel(g.dimension)}</span>
            </span>
          }
        >
          <Track domain={domain} ticks={[g.peerMedian]} size="sm">
            <Bar domain={domain} from={g.peerMedian} to={g.score} mark={g.gap > 0 ? 'fill' : 'open'} value={signed(g.gap)} />
          </Track>
        </BarRow>
      ))}
    </BarRows>
  )
}
