import { rowEchoes } from '@ncb/core'
import type { GapExplanation, PostFile } from '@ncb/core'
import { Card } from '@/components/ui'
import { GapWaterfall } from '@/components/posts/GapWaterfall'
import { PeerField } from '@/components/posts/PeerField'
import { GapBlock, LeadFigure, PairBlock, PostCard } from '@/components/posts/PostViews'
import { RowEchoes } from '@/components/posts/RowEchoes'
import { ProfileChart } from '@/components/posts/ProfileChart'
import { SpreadChart } from '@/components/posts/SpreadChart'

/**
 * Every block a post can hold, drawn from real published posts, with the
 * question it answers, the fields it reads and the rule for when it appears.
 * `/findings/blocks` renders it for readers and the studio at `/charts` renders
 * it beside every other chart. A block that is not here is not part of the
 * vocabulary. See D197 and D201.
 */

type Spec = { name: string; answers: string; reads: string; rule: string }

const SPECS = {
  lead: {
    name: "Lead number",
    answers: "What is the answer, in one figure?",
    reads: "The post's lead: the figure as printed and the words that say what it counts. Both pass the number rule.",
    rule: "Once, at the top, in the page's one dark band with the title. The figure is the number the dek turns on. It stays white.",
  },
  heading: {
    name: "Heading",
    answers: "Which side of the story am I reading?",
    reads: "Text written by the post's author.",
    rule: "A statement that could be true or false, about six words. A post opens each side of its cases with one.",
  },
  text: {
    name: "Closing line",
    answers: "So what?",
    reads: "Prose. Every number in it must be one the post stores, or the post fails validation.",
    rule: "Once, at the end, at most 45 words. It says what the charts add up to and never walks their numbers again.",
  },
  meaning: {
    name: "What it means",
    answers: "What does this exception show the rest of the world?",
    reads: "Prose in the post's `meaning`. Every number in it must be one the post stores.",
    rule: "Once, after the reading, at most 60 words. It says what any reader can take from the case and never tells the country what to do (D212).",
  },
  profile: {
    name: "Profile",
    answers: "Where is this country ahead, level or behind, across all nine?",
    reads: "Every capability's gap against the income peers' median, stored in the post, or nothing where there is no usable evidence.",
    rule: "First in every country post. The shaded middle is the gap floor. The capabilities the post explains are set in the stronger weight.",
  },
  spread: {
    name: "Spread",
    answers: "How closely does this capability follow income?",
    reads: "Every scored country's income per person and score on the capability, and the correlation, stored in the post.",
    rule: "First in every capability post. The countries the post explains are filled and named.",
  },
  field: {
    name: "Field strip",
    answers: "Where does this country sit among countries as rich as it?",
    reads: "The case's score and confidence, and each income peer's score and confidence, stored in the post.",
    rule: "Under every case. The line is the peers' median, the gap is the distance from the ringed flag to it. One sentence under it says how to read it; there is no legend.",
  },
  waterfall: {
    name: "Row bars",
    answers: "Why is the gap there?",
    reads: "Each row's value in its own unit and the points it adds to the gap or takes from it.",
    rule: "Under every case, after the field strip. One bar per row from a shared zero line, largest first, built from the chart kit. What the rows do not account for is named under the chart.",
  },
  pair: {
    name: "Twin",
    answers: "If not income, then what?",
    reads: "The subject and its twin: the income peer furthest from it on the widest case, with both scores, both incomes and every row they share.",
    rule: "Once in a country post, after the cases. The facts command picks the twin, never the writer. Filled is the subject, open is the twin, rows widest apart first.",
  },
  echoes: {
    name: "Same rows elsewhere",
    answers: "Is this one country's story, or a pattern?",
    reads: "Every published post: the rows that are one of a case's two largest drivers here and in another post.",
    rule: "At the foot of every post, drawn by the page, not written. It grows as posts are added, while the post itself stays as published.",
  },
  card: {
    name: "Post card",
    answers: "Which post do I want to read?",
    reads: "The post's title, lead and its three widest gaps, each as the peers' median and the country's score.",
    rule: "In the list at /findings and on the front page, one per finding. The bars use the waterfall's marks: filled when above the peers, open when below.",
  },
  gap: {
    name: "Case",
    answers: "What is the gap, and what does it come from?",
    reads: "One gap as the facts command printed it: country, capability, score, confidence, peers and drivers.",
    rule: "The unit every kind of post is built from. It holds the gap, the why sentence, the field strip and the row bars.",
  },
} satisfies Record<string, Spec>

function SpecCard({ spec }: { spec: Spec }) {
  return (
    <Card tone="sunken" className="mb-6 max-w-3xl">
      <p className="text-xl font-medium tracking-tight">{spec.name}</p>
      <dl className="mt-3 grid gap-x-6 gap-y-2 text-xs sm:grid-cols-[7rem_1fr]">
        <dt className="text-[var(--muted)]">Answers</dt>
        <dd>{spec.answers}</dd>
        <dt className="text-[var(--muted)]">Reads</dt>
        <dd>{spec.reads}</dd>
        <dt className="text-[var(--muted)]">When</dt>
        <dd>{spec.rule}</dd>
      </dl>
    </Card>
  )
}

function Specimen({ spec, children }: { spec: Spec; children: React.ReactNode }) {
  return (
    <section className="mb-20 border-t border-[var(--rule)] pt-8">
      <SpecCard spec={spec} />
      {children}
    </section>
  )
}

export function PostBlockSpecimens({ posts }: { posts: PostFile[] }) {
  const source = posts.find((p) => p.blocks.some((b) => b.type === 'gap' && b.gap.peerScores))
  const leadSource = posts.find((p) => p.lead)
  const pairBlock = posts.flatMap((p) => p.blocks).find((b) => b.type === 'pair')
  const echoSource = posts.find((p) => rowEchoes(p, posts).length > 0)
  const block = source?.blocks.find(
    (b): b is { type: 'gap'; gap: GapExplanation; why: string } => b.type === 'gap' && Boolean(b.gap.peerScores),
  )
  const heading = source?.blocks.find((b) => b.type === 'heading')
  const text = source?.blocks.find((b) => b.type === 'text')
  const profilePost = posts.find((p) => p.blocks.some((b) => b.type === 'profile'))
  const profileBlock = profilePost?.blocks.find((b) => b.type === 'profile')
  const spreadPost = posts.find((p) => p.blocks.some((b) => b.type === 'spread'))
  const spreadBlock = spreadPost?.blocks.find((b) => b.type === 'spread')
  const casesOf = (p: typeof source) => (p?.blocks ?? []).flatMap((b) => (b.type === 'gap' ? [b.gap] : []))
  return (
    <>
      {!source || !block ? (
        <p className="text-lg text-[var(--muted)]">No post holds a case with peer scores yet.</p>
      ) : (
        <>
          {leadSource?.lead ? (
            <Specimen spec={SPECS.lead}>
              <div className="hero-band px-6 py-10 sm:px-10">
                <LeadFigure lead={leadSource.lead} />
              </div>
            </Specimen>
          ) : null}
          {heading && heading.type === 'heading' ? (
            <Specimen spec={SPECS.heading}>
              <h2 className="text-2xl font-light leading-tight sm:text-3xl">{heading.text}</h2>
            </Specimen>
          ) : null}
          {text && text.type === 'text' ? (
            <Specimen spec={SPECS.text}>
              <p className="max-w-3xl text-lg leading-relaxed">{text.text}</p>
            </Specimen>
          ) : null}
          {text && posts.find((p) => p.meaning)?.meaning ? (
            <Specimen spec={SPECS.meaning}>
              <h2 className="text-xl font-medium tracking-tight">What it means</h2>
              <p className="mt-3 max-w-3xl text-lg leading-relaxed">{posts.find((p) => p.meaning)?.meaning}</p>
            </Specimen>
          ) : null}
          {profileBlock && profileBlock.type === 'profile' ? (
            <Specimen spec={SPECS.profile}>
              <ProfileChart profile={profileBlock.profile} cases={casesOf(profilePost).map((g) => g.dimension)} />
            </Specimen>
          ) : null}
          {spreadBlock && spreadBlock.type === 'spread' ? (
            <Specimen spec={SPECS.spread}>
              <SpreadChart spread={spreadBlock.spread} cases={casesOf(spreadPost).map((g) => g.iso3)} />
            </Specimen>
          ) : null}
          <Specimen spec={SPECS.field}>
            <PeerField gap={block.gap} legend={false} />
          </Specimen>
          <Specimen spec={SPECS.waterfall}>
            <GapWaterfall gap={block.gap} />
          </Specimen>
          <Specimen spec={SPECS.gap}>
            <GapBlock gap={block.gap} why={block.why} />
          </Specimen>
          <Specimen spec={SPECS.pair}>
            {pairBlock && pairBlock.type === 'pair' ? (
              <PairBlock pair={pairBlock.pair} why={pairBlock.why} />
            ) : (
              <p className="text-lg text-[var(--muted)]">No published post holds a twin yet. The next country post will.</p>
            )}
          </Specimen>
          {echoSource ? (
            <Specimen spec={SPECS.echoes}>
              <RowEchoes post={echoSource} posts={posts} />
            </Specimen>
          ) : null}
          <Specimen spec={SPECS.card}>
            <div className="max-w-xl">
              <PostCard post={source} />
            </div>
          </Specimen>
        </>
      )}
    </>
  )
}
