import type { CountryAgenda } from '@ncb/core'
import { readRepoText } from './files'

/**
 * The computed capability agenda for one country, written by `pnpm bench
 * agenda`. Language neutral: the page renders it through a lexicon. See D35.
 */
export async function loadAgenda(iso3: string): Promise<CountryAgenda | null> {
  try {
    const raw = await readRepoText(`data/out/agenda/${iso3.toUpperCase()}.json`)
    return JSON.parse(raw) as CountryAgenda
  } catch {
    return null
  }
}
