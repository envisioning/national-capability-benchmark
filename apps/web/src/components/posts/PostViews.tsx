import Link from 'next/link'
import { COUNTRY_NAMES, EN, MAP_PEER_COUNT, countWord, indicatorName } from '@ncb/core'
import type { Dimension, GapExplanation, LastingCase, Pair, PostFile } from '@ncb/core'
import { Card, CountryLabel, Headline, PageTitle, Score, Confidence, ConfidenceText } from '@/components/ui'
import { GapGlyph } from '@/components/posts/GapGlyph'
import { ChartFrame } from '@/components/chart/Kit'
import { ProfileChart } from '@/components/posts/ProfileChart'
import { SpreadChart } from '@/components/posts/SpreadChart'
import { GapWaterfall } from '@/components/posts/GapWaterfall'
import { PairRows } from '@/components/posts/PairRows'
import { RowEchoes } from '@/components/posts/RowEchoes'
import { PeerField } from '@/components/posts/PeerField'
import { dimensionLabel } from '@/lib/labels'
import { artefactHref, countryMapDimensionHref, decisionHref, lastingHref, postBlocksHref, postHref, postsTagHref } from '@/lib/links'

/**
 * The posts: dated explainers that open the data. Every number on these pages
 * is stored in the post file with the dataset version it came from, and every
 * tag is a link to the other posts that carry it. See D195.
 */

/** A post's date, ISO 8601 as stored. */
const dateLabel = (iso: string): string => iso.slice(0, 10)

const countryName = (iso3: string): string => COUNTRY_NAMES[iso3] ?? iso3

function Tags({ post }: { post: PostFile }) {
  const chip = 'rounded-full border border-[var(--rule)] px-3 py-1 text-xs font-medium hover:border-[var(--foreground)]'
  return (
    <ul className="flex flex-wrap gap-2">
      {post.tags.countries.map((iso3) => (
        <li key={iso3}>
          <Link href={postsTagHref({ country: iso3 })} className={chip}>
            {countryName(iso3)}
          </Link>
        </li>
      ))}
      {post.tags.dimensions.map((dimension) => (
        <li key={dimension}>
          <Link href={postsTagHref({ dimension })} className={chip}>
            {dimensionLabel(dimension)}
          </Link>
        </li>
      ))}
    </ul>
  )
}

/** The date, and on the post page the way to how posts are made. The dataset version sits at the foot (D201). */
function Dateline({ post, link = true }: { post: PostFile; link?: boolean }) {
  return (
    <p className="mt-3 text-xs text-[var(--muted)]">
      {dateLabel(post.date)}
      {link ? (
        <>
          {' · '}
          <Link href={postsTagHref({})} className="underline underline-offset-2">
            All findings
          </Link>
          {' · '}
          <Link href={decisionHref('D195')} className="underline underline-offset-2">
            How findings are made
          </Link>
        </>
      ) : null}
    </p>
  )
}

/** What the list is narrowed to, as a reader would say it. */
export type PostFilter = { country?: string | undefined; dimension?: Dimension | undefined; indicator?: string | undefined }

export function filterPosts(posts: PostFile[], filter: PostFilter): PostFile[] {
  return posts.filter(
    (p) =>
      (!filter.country || p.tags.countries.includes(filter.country)) &&
      (!filter.dimension || p.tags.dimensions.includes(filter.dimension)) &&
      (!filter.indicator || p.tags.indicators.includes(filter.indicator)),
  )
}

const filterLabel = (filter: PostFilter): string | null =>
  filter.country
    ? countryName(filter.country)
    : filter.dimension
      ? dimensionLabel(filter.dimension)
      : filter.indicator
        ? indicatorName(EN, filter.indicator)
        : null

/**
 * One post in the list: the question, the title, the lead number and the
 * post's widest gaps drawn small, so a reader can tell posts apart before
 * reading a word of them. The figure sits in the page's ink: the list has no
 * dark band, and lime stays with the charts. See D199.
 */
export function PostCard({ post }: { post: PostFile }) {
  /* The whole card is the post's link: the title's link stretches over the
     card, and the tags sit above that layer so each still opens its filter.
     A link inside a link is invalid HTML, which is why the card is not an
     anchor itself. See D211. */
  return (
    <Card
      tone="plain"
      padding="lg"
      className="group relative flex h-full flex-col transition-colors duration-200 hover:border-[var(--foreground)]"
    >
      <h2 className="text-2xl font-light leading-tight">
        <Link
          href={postHref(post.slug)}
          className="group-hover:underline after:absolute after:inset-0 after:rounded-lg after:content-['']"
        >
          {post.title}
        </Link>
      </h2>
      {post.lead ? (
        <div className="mt-5">
          <p className="text-xs leading-snug text-[var(--muted)]">{post.lead.caption}</p>
          <p className="mt-2 text-4xl font-light leading-none tabular-nums">{post.lead.figure}</p>
        </div>
      ) : (
        <p className="mt-4 text-lg leading-relaxed">{post.dek}</p>
      )}
      <div className="mt-5">
        <GapGlyph post={post} />
      </div>
      <div className="mt-auto pt-5">
        <div className="relative z-10">
          <Tags post={post} />
        </div>
        <Dateline post={post} link={false} />
      </div>
    </Card>
  )
}

/** How many other findings close a finding's page. */
const MORE_FINDINGS = 2

/**
 * The newest other findings, as cards, so a finding's page always leads to
 * the next one and to the list. Those that share a country or a capability
 * with this one come first. See D213.
 */
export function MoreFindings({ post, posts }: { post: PostFile; posts: PostFile[] }) {
  const shares = (p: PostFile) =>
    p.tags.countries.some((c) => post.tags.countries.includes(c)) ||
    p.tags.dimensions.some((d) => post.tags.dimensions.includes(d))
  const others = posts.filter((p) => p.slug !== post.slug)
  const more = [...others.filter(shares), ...others.filter((p) => !shares(p))].slice(0, MORE_FINDINGS)
  if (more.length === 0) return null
  return (
    <section className="mt-16 border-t border-[var(--rule)] pt-6">
      <h2 className="text-xl font-medium tracking-tight">More findings</h2>
      <ul className="mt-6 grid gap-6 md:grid-cols-2">
        {more.map((p) => (
          <li key={p.slug}>
            <PostCard post={p} />
          </li>
        ))}
      </ul>
      <p className="mt-6 text-xs">
        <Link href={postsTagHref({})} className="underline underline-offset-4">
          All findings
        </Link>
      </p>
    </section>
  )
}

/**
 * Findings that carry one tag, as cards, for the page about that country or
 * capability. Nothing renders when none does. See D213.
 */
export function FindingsAbout({
  posts,
  tag,
  title,
}: {
  posts: PostFile[]
  tag: { country?: string; dimension?: Dimension }
  title: string
}) {
  const shown = filterPosts(posts, tag)
  if (shown.length === 0) return null
  return (
    <section className="mt-16">
      <h2 className="text-2xl font-light leading-tight sm:text-3xl">{title}</h2>
      <ul className="mt-6 grid gap-6 md:grid-cols-2">
        {shown.slice(0, 4).map((p) => (
          <li key={p.slug}>
            <PostCard post={p} />
          </li>
        ))}
      </ul>
      {shown.length > 4 ? (
        <p className="mt-6 text-xs">
          <Link href={postsTagHref(tag)} className="underline underline-offset-4">
            All {shown.length} findings
          </Link>
        </p>
      ) : null}
    </section>
  )
}

export function PostList({ posts, filter }: { posts: PostFile[]; filter: PostFilter }) {
  const label = filterLabel(filter)
  const shown = filterPosts(posts, filter)
  return (
    <div>
      <PageTitle>{label ? `Findings about ${label}` : 'Findings'}</PageTitle>
      <Headline>
        Each finding is one country or capability that breaks from income, the numbers behind it, and what it shows everyone else.
        {label ? (
          <>
            {' '}
            <Link href={postsTagHref({})} className="underline underline-offset-4">
              See every finding
            </Link>
          </>
        ) : null}
      </Headline>
      {shown.length === 0 ? (
        <p className="text-lg text-[var(--muted)]">No finding carries this tag yet.</p>
      ) : (
        <ul className="grid gap-6 md:grid-cols-2">
          {shown.map((post) => (
            <li key={post.slug}>
              <PostCard post={post} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

const signed = (n: number): string => `${n > 0 ? '+' : ''}${n.toFixed(1)}`

/** The twin: the subject beside the income peer furthest from it on one capability, and why (D200). */
const perHead = (v: number): string => `$${Math.round(v).toLocaleString('en-US')}`

export function PairBlock({ pair, why }: { pair: Pair; why: string }) {
  return (
    <section className="mb-14 border-t border-[var(--rule)] pt-6">
      <h3 className="text-xl font-medium tracking-tight">
        {countryName(pair.a.iso3)} and {countryName(pair.b.iso3)}: income peers, far apart on{' '}
        {dimensionLabel(pair.dimension).toLowerCase()}
      </h3>
      <p className="mt-3 max-w-3xl text-xs leading-relaxed text-[var(--muted)]">
        Why these two: of the {countWord(MAP_PEER_COUNT)} countries nearest {countryName(pair.a.iso3)} in income per person,{' '}
        {countryName(pair.b.iso3)} is the one furthest from it on {dimensionLabel(pair.dimension)}.
        {pair.a.gdpPerCapita !== null && pair.b.gdpPerCapita !== null
          ? ` ${countryName(pair.a.iso3)} earns ${perHead(pair.a.gdpPerCapita)} a head, ${countryName(pair.b.iso3)} ${perHead(pair.b.gdpPerCapita)}.`
          : null}
      </p>
      <p className="mt-4 max-w-3xl text-lg leading-relaxed">{why}</p>
      <div className="mt-8">
        <PairRows pair={pair} />
      </div>
    </section>
  )
}

/** Whether the gap is an old one, in one line under the case. See D214. */
function LastingLine({ item }: { item: LastingCase }) {
  const read = item.years.filter((y) => y.gap !== null)
  const words =
    item.reading === 'lasting'
      ? 'This gap lasts.'
      : item.reading === 'recent'
        ? 'This gap is recent.'
        : item.reading === 'one-row'
          ? `Without ${listed(item.carriedBy.map((id) => indicatorName(EN, id)))}, this gap closes.`
          : 'Older data is missing, so nobody can say yet if this gap lasts.'
  return (
    <p className="mt-6 max-w-3xl text-lg leading-relaxed">
      {words}
      {read.length > 0 && item.reading !== 'unread'
        ? ` It was ${read.map((y) => `${signed(y.gap as number)} in ${y.year}`).reverse().join(' and ')}.`
        : null}{' '}
      <Link href={lastingHref} className="underline underline-offset-4">
        Which exceptions last
      </Link>
    </p>
  )
}

const listed = (names: string[]): string =>
  names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} or ${names[names.length - 1]}`

export function GapBlock({ gap, why, lasting }: { gap: GapExplanation; why: string; lasting?: LastingCase | undefined }) {
  const limits = [...gap.countryArtefacts, ...gap.dimensionArtefacts]
  return (
    <section className="mb-14 border-t border-[var(--rule)] pt-6">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <h3 className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xl font-medium tracking-tight">
          <CountryLabel iso3={gap.iso3} name={countryName(gap.iso3)} />
          <span className="font-light text-[var(--muted)]">{dimensionLabel(gap.dimension)}</span>
        </h3>
        <p className="text-3xl font-light leading-none tabular-nums">
          {signed(gap.gap)}
          <span className="ml-2 text-xs font-medium text-[var(--muted)]">points {gap.gap >= 0 ? 'ahead' : 'behind'}</span>
        </p>
      </div>
      <dl className="mt-4 flex flex-wrap items-center gap-x-8 gap-y-2 text-xs">
        <div className="flex items-center gap-2">
          <dt className="text-[var(--muted)]">{countryName(gap.iso3)}</dt>
          <dd>
            <Score value={gap.score} />
          </dd>
        </div>
        <div className="flex items-center gap-2">
          <dt className="text-[var(--muted)]">Median of {gap.peersScored} countries with similar income</dt>
          <dd>
            <Score value={gap.peerMedian} />
          </dd>
        </div>
        <div className="flex items-center gap-2">
          <dt className="text-[var(--muted)]">Confidence</dt>
          <dd>
            <ConfidenceText value={gap.confidence} />
          </dd>
        </div>
      </dl>
      <p className="mt-4 max-w-3xl text-lg leading-relaxed">{why}</p>
      {gap.peerScores ? (
        <div className="mt-6">
          <ChartFrame
            title={`Where ${countryName(gap.iso3)} sits among countries with similar income`}
            caption="Each flag is a country, on the 0 to 100 scale. The line is the peers' median; a broken ring means thin evidence."
          >
            <PeerField gap={gap} legend={false} />
          </ChartFrame>
        </div>
      ) : null}
      <div className="mt-8">
        <GapWaterfall gap={gap} />
      </div>
      {lasting ? <LastingLine item={lasting} /> : null}
      <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs">
        <Link href={countryMapDimensionHref(gap.iso3, gap.dimension)} className="underline underline-offset-2">
          {countryName(gap.iso3)} on {dimensionLabel(gap.dimension).toLowerCase()}, against its peers
        </Link>
        {limits.length > 0 ? (
          <span className="text-[var(--muted)]">
            Known limits:{' '}
            {limits.map((id, i) => (
              <span key={id}>
                {i > 0 ? ', ' : null}
                <Link href={artefactHref(id)} className="underline underline-offset-2">
                  {id}
                </Link>
              </span>
            ))}
          </span>
        ) : null}
      </p>
    </section>
  )
}

/** The lead number and what it counts. It sits on the dark band, so it reads the band's tokens. */
export function LeadFigure({ lead }: { lead: NonNullable<PostFile['lead']> }) {
  return (
    <div className="grid max-w-4xl gap-x-8 gap-y-3 sm:grid-cols-[auto_1fr] sm:items-end">
      <p className="text-6xl font-light leading-none tabular-nums sm:text-8xl">{lead.figure}</p>
      <p className="max-w-md pb-1 text-lg leading-snug text-[var(--muted)] sm:pb-2">{lead.caption}</p>
    </div>
  )
}

/**
 * The top of a post: the page's one dark band (DESIGN.md allows one above the
 * footer, and a post page has no other). It holds the question, the title and
 * the lead number, the one figure the post turns on, so a reader who stops here
 * still leaves with the answer. The figure stays white: lime belongs to the
 * charts below. A post without a lead keeps the band and drops the figure. See
 * D198.
 */
export function PostTop({ post }: { post: PostFile }) {
  return (
    <header className="hero-band full-bleed -mt-12 mb-12 sm:-mt-16">
      <div className="m-auto max-w-6xl px-6 py-12 sm:px-12 sm:py-16">
        <div className="max-w-4xl">
          <PageTitle>{post.title}</PageTitle>
        </div>
        <Dateline post={post} />
        {post.lead ? (
          <div className="mt-10 border-t border-[var(--rule)] pt-8">
            <LeadFigure lead={post.lead} />
          </div>
        ) : null}
        <div className="mb-0 max-w-3xl [&>p]:mb-0">
          <Headline>{post.dek}</Headline>
        </div>
      </div>
    </header>
  )
}

export function PostArticle({
  post,
  posts = [],
  lasting = [],
}: {
  post: PostFile
  posts?: PostFile[]
  lasting?: LastingCase[]
}) {
  return (
    <article>
      <PostTop post={post} />
      {post.blocks.map((block, i) => {
        const caseDimensions = post.blocks.flatMap((b) => (b.type === 'gap' ? [b.gap.dimension] : []))
        const caseCountries = post.blocks.flatMap((b) => (b.type === 'gap' ? [b.gap.iso3] : []))
        switch (block.type) {
          case 'text':
            return (
              <p key={i} className="mb-6 max-w-3xl text-lg leading-relaxed">
                {block.text}
              </p>
            )
          case 'heading':
            return (
              <h2 key={i} className="mb-6 mt-14 text-2xl font-light leading-tight sm:text-3xl">
                {block.text}
              </h2>
            )
          case 'gap':
            return (
              <GapBlock
                key={i}
                gap={block.gap}
                why={block.why}
                lasting={lasting.find((c) => c.iso3 === block.gap.iso3 && c.dimension === block.gap.dimension)}
              />
            )
          case 'pair':
            return <PairBlock key={i} pair={block.pair} why={block.why} />
          case 'profile':
            return (
              <section key={i} className="mb-14">
                <ProfileChart profile={block.profile} cases={caseDimensions} />
              </section>
            )
          case 'spread':
            return (
              <section key={i} className="mb-14">
                <SpreadChart spread={block.spread} cases={caseCountries} />
              </section>
            )
        }
      })}
      {post.meaning ? (
        /* What the case shows everyone else, last in the reading and before the
           rows it shares with other posts. See D212. */
        <section className="mt-16 border-t border-[var(--rule)] pt-6">
          <h2 className="text-xl font-medium tracking-tight">What it means</h2>
          <p className="mt-3 max-w-3xl text-lg leading-relaxed">{post.meaning}</p>
        </section>
      ) : null}
      <RowEchoes post={post} posts={posts} />
      <MoreFindings post={post} posts={posts} />
      <section className="mt-16 border-t border-[var(--rule)] pt-6">
        <h2 className="text-xl font-medium tracking-tight">How the gaps are read</h2>
        <p className="mt-3 max-w-3xl text-lg leading-relaxed">
          A country&apos;s income peers are the 10 countries nearest to it in GDP per head, on a log
          scale. The gap is its score minus their median score. A score is the mean of its rows, so
          each row adds its distance from the peers&apos; median on that row, divided by the number of
          rows. Each bar under a gap is that share, and it is why the explanation can name the rows
          that carry the gap.{' '}
          <Link href={postBlocksHref} className="underline underline-offset-2">
            How a post is drawn
          </Link>
        </p>
        <p className="mt-3 text-xs text-[var(--muted)]">Read from dataset {post.datasetVersion}, which this post keeps as published.</p>
        <div className="mt-6">
          <Tags post={post} />
        </div>
      </section>
    </article>
  )
}
