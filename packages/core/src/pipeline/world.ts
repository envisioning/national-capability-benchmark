import { WB_API_BASE } from '../model/sources.js'
import { OUTSIDE_WORLD_BANK, WorldFile } from '../model/world.js'
import type { WorldEconomy } from '../model/world.js'

/**
 * Fetch the world the frame is a part of: every World Bank economy, the
 * aggregates removed, with its latest population. Two requests. The economies
 * in OUTSIDE_WORLD_BANK are appended with no population. See D204.
 */

export const WB_ECONOMIES_URL = `${WB_API_BASE}/country?format=json&per_page=400`
export const WB_POPULATION_URL = `${WB_API_BASE}/country/all/indicator/SP.POP.TOTL?format=json&per_page=20000&mrnev=1`

type WbCountry = {
  id: string
  iso2Code: string
  name: string
  region: { id: string; value: string }
  incomeLevel: { id: string; value: string }
}

type WbValue = { countryiso3code: string; date: string; value: number | null }

async function wbJson<T>(url: string): Promise<T[]> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`World Bank ${res.status} for ${url}`)
  const body = (await res.json()) as unknown
  if (!Array.isArray(body) || !Array.isArray(body[1])) {
    throw new Error(`World Bank answered without data for ${url}: ${JSON.stringify(body).slice(0, 200)}`)
  }
  return body[1] as T[]
}

/** Build the world file from the two World Bank answers. Pure, so the test can feed it. */
export function parseWorld(
  countries: readonly WbCountry[],
  population: readonly WbValue[],
  generatedAt = new Date().toISOString(),
): WorldFile {
  const pop = new Map(
    population
      .filter((v) => v.value !== null)
      .map((v) => [v.countryiso3code, { value: Math.round(v.value as number), year: Number(v.date) }]),
  )
  const economies: WorldEconomy[] = countries
    .filter((c) => c.region.value.trim() !== 'Aggregates' && c.region.id !== 'NA')
    .map((c) => ({
      iso3: c.id,
      iso2: c.iso2Code,
      name: c.name.trim(),
      region: c.region.value.trim(),
      incomeGroup: c.incomeLevel.value.trim() && c.incomeLevel.id !== 'INX' ? c.incomeLevel.value.trim() : null,
      population: pop.get(c.id)?.value ?? null,
      populationYear: pop.get(c.id)?.year ?? null,
    }))
  const listed = new Set(economies.map((e) => e.iso3))
  for (const extra of OUTSIDE_WORLD_BANK) {
    if (listed.has(extra.iso3)) continue
    economies.push({
      iso3: extra.iso3,
      iso2: extra.iso2,
      name: extra.name,
      region: extra.region,
      incomeGroup: null,
      population: null,
      populationYear: null,
      note: extra.reason,
    })
  }
  economies.sort((a, b) => a.iso3.localeCompare(b.iso3))
  return WorldFile.parse({
    generatedAt,
    source: 'World Bank API v2, economies with aggregates removed, latest total population (SP.POP.TOTL)',
    sourceUrl: WB_ECONOMIES_URL,
    populationSourceUrl: WB_POPULATION_URL,
    economies,
  })
}

export async function fetchWorld(): Promise<WorldFile> {
  const [countries, population] = await Promise.all([
    wbJson<WbCountry>(WB_ECONOMIES_URL),
    wbJson<WbValue>(WB_POPULATION_URL),
  ])
  return parseWorld(countries, population)
}
