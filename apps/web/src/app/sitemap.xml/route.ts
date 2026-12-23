import { COUNTRIES, DIMENSIONS, LEXICONS, MAP_DIMENSIONS, STORY_IDS } from '@ncb/core'
import { loadIndex, loadPosts } from '@/lib/data'
import { COUNTRY_LAYERS, INSTITUTION_MAPS } from '@/lib/layers'
import { METHOD_PAGES } from '@/lib/nav'
import {
  absoluteHref,
  aboutHref,
  agendasIndexHref,
  agendaHref,
  capabilitiesHref,
  capabilityHref,
  capabilityMapHref,
  objectionsHref,
  changelogHref,
  compareBaseHref,
  contactHref,
  countriesHref,
  countriesHistoryHref,
  completenessHref,
  exploreHref,
  gapsHref,
  institutionNetworkHref,
  countryLayerHref,
  countryMapDimensionHref,
  countryMapHref,
  countryProfileHref,
  digestHref,
  lastingHref,
  layerSectionHref,
  pressHref,
  postHref,
  postsHref,
  storyHref,
  supportHref,
  thesisHref,
} from '@/lib/links'

export const dynamic = 'force-static'

function xml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

export async function GET(): Promise<Response> {
  const index = await loadIndex()
  const lastmod = index?.generatedAt
  const date = index?.generatedAt?.slice(0, 10) ?? new Date().toISOString().slice(0, 10)
  const paths = new Map<string, string | undefined>()
  const add = (path: string, modified = lastmod) => paths.set(path, modified)

  add('/')
  add(countriesHref)
  add(countriesHistoryHref)
  add(completenessHref)
  /* The bare comparison page only. A combination is a reader's selection, not
     a published page, and 135 countries make more pairs than a crawl map should
     carry. See D70. */
  add(compareBaseHref)
  add(capabilitiesHref)
  for (const dimension of DIMENSIONS) add(capabilityHref(dimension))
  add(agendasIndexHref)
  add(thesisHref)
  add(exploreHref())
  for (const iso3 of INSTITUTION_MAPS) add(institutionNetworkHref(iso3))
  /* Every country layer and the sections it holds of its own. A section that
     still lives in the ground layer is already listed there. See D69. */
  for (const layer of COUNTRY_LAYERS) {
    add(countryLayerHref(layer))
    for (const section of layer.sections) {
      if (section.slug) add(layerSectionHref(layer, section))
    }
    /* The map section's pages, one per capability, under its index. See D133. */
    for (const dimension of MAP_DIMENSIONS) {
      const href = capabilityMapHref(layer.iso3, dimension)
      if (href) add(href)
    }
    /* The story pages, one per story, where the layer's lexicon names them. See D192. */
    const slugs = LEXICONS[layer.lang]?.stories?.slugs
    if (slugs) {
      for (const id of STORY_IDS) {
        const href = storyHref(layer.iso3, slugs[id])
        if (href) add(href)
      }
    }
  }
  add(aboutHref)
  add(pressHref)
  add(postsHref)
  add(lastingHref)
  for (const post of await loadPosts()) add(postHref(post.slug))
  add(changelogHref)
  add(supportHref)
  add(gapsHref)
  add(objectionsHref)
  add(contactHref)
  for (const entry of METHOD_PAGES) add(entry.href)
  for (const country of COUNTRIES) {
    add(countryProfileHref(country.iso3))
    add(agendaHref(country.iso3))
    /* The ground-layer map, an index and one page per capability, for every
       country. See D136. */
    add(countryMapHref(country.iso3))
    for (const dimension of MAP_DIMENSIONS) add(countryMapDimensionHref(country.iso3, dimension))
  }
  add(digestHref(date), date)

  const urls = [...paths.entries()]
    .map(
      ([path, modified]) => `
  <url>
    <loc>${xml(absoluteHref(path))}</loc>${modified ? `
    <lastmod>${xml(modified)}</lastmod>` : ''}
  </url>`,
    )
    .join('')
  const body = `<?xml version="1.0" encoding="utf-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}
</urlset>
`

  return new Response(body, {
    headers: {
      'content-type': 'application/xml; charset=utf-8',
      'cache-control': 'public, max-age=3600, s-maxage=86400',
    },
  })
}
