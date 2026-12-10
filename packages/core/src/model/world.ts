import { z } from 'zod'

/**
 * The world the benchmark is measured against: every economy, in or out of
 * the frame.
 *
 * `countries.ts` holds the frame, the countries that are scored. This file
 * holds the universe the frame is a part of, so a reader can see who is
 * missing and why. The list is the World Bank's economies with the
 * aggregates removed, because the World Bank is the source most rows come
 * from and the D153 rule already counts its candidates against that list.
 * `bench world fetch` writes it to `data/world/economies.json` with each
 * economy's latest population. Nothing here is scored, and nothing in
 * scoring reads it. See D204.
 */

/** The D153 entry rule: an economy of a million people or more may join the frame. */
export const FRAME_MIN_POPULATION = 1_000_000

/**
 * Economies the World Bank API does not list. Each is named here with the
 * reason, and none carries a population, because the project does not type
 * a population by hand.
 */
export const OUTSIDE_WORLD_BANK = [
  {
    iso3: 'TWN',
    iso2: 'TW',
    name: 'Taiwan',
    region: 'East Asia & Pacific',
    reason: 'Not in the World Bank API, so no World Bank row reaches it',
  },
] as const

export const WorldEconomy = z.object({
  iso3: z.string().regex(/^[A-Z]{3}$/),
  iso2: z.string().regex(/^[A-Z0-9]{2}$/),
  name: z.string().min(1),
  region: z.string().min(1),
  /** The World Bank income group, or null where it does not classify one. */
  incomeGroup: z.string().nullable(),
  population: z.number().int().nonnegative().nullable(),
  populationYear: z.number().int().nullable(),
  /** Set only for an economy from OUTSIDE_WORLD_BANK. */
  note: z.string().optional(),
})
export type WorldEconomy = z.infer<typeof WorldEconomy>

export const WorldFile = z.object({
  generatedAt: z.string(),
  source: z.string(),
  sourceUrl: z.string().url(),
  populationSourceUrl: z.string().url(),
  economies: z.array(WorldEconomy).min(1),
})
export type WorldFile = z.infer<typeof WorldFile>

/** The ISO alpha-2 codes the World Bank uses that are not ISO codes, so no flag is drawn from them. */
const NON_ISO_ALPHA2 = new Set(['JG'])

/** The flag emoji for any economy in the world file. Empty where the code is not an ISO one. */
export const flagFromIso2 = (iso2: string): string =>
  /^[A-Z]{2}$/.test(iso2) && !NON_ISO_ALPHA2.has(iso2)
    ? String.fromCodePoint(...[...iso2].map((letter) => 0x1f1e6 + letter.charCodeAt(0) - 65))
    : ''
