import { z } from 'zod'
import { DimensionEnum } from './schema.js'

/**
 * Posts: dated explainers that open the data to a reader who will not read a
 * table. A post is one file in `data/posts`, written by an agent from facts a
 * `bench post` command computed. Every number a post prints is stored in the
 * file with the dataset version it was read from, so a post is a closed
 * edition: it never changes when the data does. The tags make the posts
 * navigable by country, capability, indicator and kind. See D195.
 */

export const GapDriverSchema = z.object({
  indicatorId: z.string(),
  unit: z.string(),
  value: z.number().nullable(),
  year: z.number().nullable(),
  position: z.number(),
  peerPosition: z.number(),
  contribution: z.number(),
})

export const GapExplanationSchema = z.object({
  iso3: z.string(),
  country: z.string(),
  dimension: DimensionEnum,
  score: z.number(),
  confidence: z.number(),
  peerMedian: z.number(),
  peersScored: z.number(),
  gap: z.number(),
  peers: z.array(z.string()),
  /** Each peer's score and confidence on the capability, for the field strip (D197). Absent in posts before it. */
  peerScores: z.array(z.object({ iso3: z.string(), score: z.number(), confidence: z.number() })).optional(),
  drivers: z.array(GapDriverSchema),
  rowsCounted: z.number(),
  countryArtefacts: z.array(z.string()),
  dimensionArtefacts: z.array(z.string()),
})

/** One country in a pair: its score on the capability and its income. */
export const PairSideSchema = z.object({
  iso3: z.string(),
  score: z.number(),
  confidence: z.number(),
  /** GDP per head in current US dollars, and its year, or null where none is published. */
  gdpPerCapita: z.number().nullable(),
  incomeYear: z.number().nullable(),
})

/** One row of the capability, read for both countries of a pair. */
export const PairRowSchema = z.object({
  indicatorId: z.string(),
  unit: z.string(),
  a: z.object({ value: z.number().nullable(), year: z.number().nullable(), position: z.number() }),
  b: z.object({ value: z.number().nullable(), year: z.number().nullable(), position: z.number() }),
  /**
   * What the row's 0 and 100 stand for, in the row's own unit, read from the
   * same release: the value at each end of the scale, and whether more than
   * one country sits there, which means the end holds that value or beyond.
   * Optional because posts written before D212 did not store it. See D212.
   */
  ends: z
    .object({
      zero: z.object({ value: z.number(), beyond: z.boolean() }),
      hundred: z.object({ value: z.number(), beyond: z.boolean() }),
    })
    .optional(),
})

/**
 * Two countries with about the same income and far apart on one capability:
 * the post's subject (`a`) and its twin (`b`), the income peer whose score is
 * furthest from the subject's. Rows are the ones both countries have, widest
 * difference first. See D200.
 */
export const PairSchema = z.object({
  dimension: DimensionEnum,
  a: PairSideSchema,
  b: PairSideSchema,
  rows: z.array(PairRowSchema),
})

/**
 * One country's whole profile against its income peers: every capability,
 * its score, the peers' median and the gap, or nulls where the capability has
 * no usable evidence. Drawn as one chart so the prose never lists what sits
 * level with the peers (D201).
 */
export const ProfileRowSchema = z.object({
  dimension: DimensionEnum,
  score: z.number().nullable(),
  peerMedian: z.number().nullable(),
  gap: z.number().nullable(),
  confidence: z.number().nullable(),
})
export const ProfileSchema = z.object({ iso3: z.string(), gapFloor: z.number(), rows: z.array(ProfileRowSchema) })

/**
 * One capability against income for every scored country: the scatter a
 * capability post opens on, with the correlation it turns on (D201).
 */
export const SpreadPointSchema = z.object({ iso3: z.string(), income: z.number(), score: z.number() })
export const SpreadSchema = z.object({
  dimension: DimensionEnum,
  r: z.number(),
  points: z.array(SpreadPointSchema),
})

/** The kinds of post. A new kind needs a `bench post` generator and a decision entry. */
export const POST_KINDS = ['income-gaps', 'country', 'capability'] as const
export const PostKindEnum = z.enum(POST_KINDS)

export const PostBlock = z.discriminatedUnion('type', [
  /** A paragraph of prose. Every number in it must be one the post stores. */
  z.object({ type: z.literal('text'), text: z.string() }),
  z.object({ type: z.literal('heading'), text: z.string() }),
  /** One gap with its drivers, and the sentence that says why. */
  z.object({ type: z.literal('gap'), gap: GapExplanationSchema, why: z.string() }),
  /** The subject beside its twin on one capability, and the sentence that says what separates them (D200). */
  z.object({ type: z.literal('pair'), pair: PairSchema, why: z.string() }),
  /** A country's nine capabilities against its income peers, as one chart (D201). */
  z.object({ type: z.literal('profile'), profile: ProfileSchema }),
  /** A capability against income across every scored country, as one chart (D201). */
  z.object({ type: z.literal('spread'), spread: SpreadSchema }),
])

export const PostFile = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  kind: PostKindEnum,
  /** The country (ISO3) or capability a `country` or `capability` post is about. The daily queue reads it (D196). */
  subject: z.string().optional(),
  /** The question the post answers, in the reader's words. */
  question: z.string(),
  title: z.string(),
  /** One or two sentences under the title: the answer. */
  dek: z.string(),
  /**
   * The one number the post turns on, printed large in the dark band at the top,
   * with the words that say what it counts. The figure is text as printed, such
   * as "+53.8" or "54.5%", and the number rule checks it like prose (D198).
   */
  lead: z.object({ figure: z.string(), caption: z.string() }).optional(),
  /**
   * What the exception shows the rest of the world: one or two sentences,
   * drawn from the post's own charts, on what a reader in any country can
   * take from it. It interprets and never tells the subject what to do.
   * Optional in the schema so a draft parses; `shapeProblems` requires it on
   * every published post. See D212.
   */
  meaning: z.string().optional(),
  datasetVersion: z.string(),
  /** When the data the post read was generated. */
  dataGeneratedAt: z.string(),
  /** Named figures the prose quotes that no block holds, such as the factor test's share. */
  figures: z.record(z.string(), z.number()),
  tags: z.object({
    countries: z.array(z.string()),
    dimensions: z.array(DimensionEnum),
    indicators: z.array(z.string()),
  }),
  blocks: z.array(PostBlock),
})

export type GapDriver = z.infer<typeof GapDriverSchema>
export type PairSide = z.infer<typeof PairSideSchema>
export type PairRow = z.infer<typeof PairRowSchema>
export type Pair = z.infer<typeof PairSchema>
export type GapExplanation = z.infer<typeof GapExplanationSchema>
export type Profile = z.infer<typeof ProfileSchema>
export type ProfileRow = z.infer<typeof ProfileRowSchema>
export type Spread = z.infer<typeof SpreadSchema>
export type PostKind = z.infer<typeof PostKindEnum>
export type PostBlock = z.infer<typeof PostBlock>
export type PostFile = z.infer<typeof PostFile>
