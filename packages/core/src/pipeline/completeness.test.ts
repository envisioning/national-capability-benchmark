/*
 * The completeness reading: every economy gets one status, and the four
 * shares count the same economies the statuses do. See D204.
 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { DIMENSIONS } from '../model/dimensions.js'
import type { WorldFile } from '../model/world.js'
import { buildCompleteness } from './completeness.js'

const economy = (iso3: string, population: number | null, region = 'Latin America & Caribbean') => ({
  iso3,
  iso2: iso3.slice(0, 2),
  name: iso3,
  region,
  incomeGroup: null,
  population,
  populationYear: population === null ? null : 2025,
})

const world: WorldFile = {
  generatedAt: '2026-12-10T00:00:00.000Z',
  source: 'test',
  sourceUrl: 'https://example.org/countries',
  populationSourceUrl: 'https://example.org/population',
  economies: [
    economy('BRA', 200_000_000),
    economy('VEN', 28_000_000),
    economy('GAB', 2_500_000, 'Sub-Saharan Africa'),
    economy('ABW', 100_000),
    economy('TWN', null, 'East Asia & Pacific'),
  ],
}

const all = Object.fromEntries(DIMENSIONS.map((d) => [d, { score: 50, observedIndicators: 3 }]))
const three = Object.fromEntries(DIMENSIONS.map((d, i) => [d, { score: i < 3 ? 50 : null }]))
const frame = [
  { iso3: 'BRA', name: 'Brazil' },
  { iso3: 'VEN', name: 'Venezuela' },
]

test('each economy gets one status from the frame, its scores and its population', () => {
  const c = buildCompleteness(world, [{ iso3: 'BRA', dimensions: all }, { iso3: 'VEN', dimensions: three }], frame)
  const status = Object.fromEntries(c.economies.map((e) => [e.iso3, e.status]))
  assert.deepEqual(status, { BRA: 'complete', VEN: 'partial', GAB: 'eligible', ABW: 'small', TWN: 'unlisted' })
  assert.equal(c.economies.find((e) => e.iso3 === 'VEN')?.scores, 3)
  assert.deepEqual(c.economies.find((e) => e.iso3 === 'VEN')?.cells.slice(0, 4), ['scored', 'scored', 'scored', 'floor'])
  assert.ok(c.economies.find((e) => e.iso3 === 'GAB')?.cells.every((cell) => cell === null))
  assert.equal(c.economies.find((e) => e.iso3 === 'BRA')?.name, 'Brazil', 'the registry name wins')
  assert.equal(c.economies.find((e) => e.iso3 === 'BRA')?.rows, 3 * DIMENSIONS.length)
  assert.equal(c.economies.find((e) => e.iso3 === 'GAB')?.rows, null)
  assert.ok(c.rowsAsked >= 3 * DIMENSIONS.length, 'the denominator holds every scored row and gap')
  assert.ok(c.rowsScored <= c.rowsAsked)
  assert.deepEqual(c.measurable, { covered: c.rowsScored, total: c.rowsAsked, share: c.rowsScored / c.rowsAsked })
})

test('the shares count the same economies the statuses do', () => {
  const c = buildCompleteness(world, [{ iso3: 'BRA', dimensions: all }, { iso3: 'VEN', dimensions: three }], frame)
  assert.deepEqual(c.countries, { covered: 2, total: 5, share: 0.4 })
  assert.equal(c.eligible.covered, 2)
  assert.equal(c.eligible.total, 3)
  assert.equal(c.population.covered, 228_000_000)
  assert.equal(c.population.total, 230_600_000)
  assert.equal(c.scores.covered, DIMENSIONS.length + 3)
  assert.equal(c.scores.total, 2 * DIMENSIONS.length)
  assert.equal(c.economies.length, Object.values(c.counts).reduce((a, b) => a + b, 0))
})

test('a frame country the world file does not list is reported, not dropped silently', () => {
  const c = buildCompleteness(world, [], [...frame, { iso3: 'XXX', name: 'Nowhere' }])
  assert.deepEqual(c.missingFromWorld, ['XXX'])
})

test('a frame country with no scored output counts as partial with zero scores', () => {
  const c = buildCompleteness(world, [], frame)
  assert.equal(c.economies.find((e) => e.iso3 === 'BRA')?.status, 'partial')
  assert.equal(c.scores.covered, 0)
})
