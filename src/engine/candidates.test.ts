import { describe, expect, it } from 'vitest'
import { rectangleContour } from '@/lib/geometry'
import type { MaterialSpec, PatternSpec } from '@/types/project'
import { generateCandidates } from './candidates'

const straight: PatternSpec = { pattern: 'straight', brickOffsetPct: 50, orientationDeg: 0, startPoint: { x: 0, y: 0 } }

function tile(overrides: Partial<MaterialSpec> = {}): MaterialSpec {
  return {
    type: 'tile',
    unitWidth: 1000,
    unitLength: 1000,
    groutWidth: 0,
    expansionGap: 0,
    wasteMarginPct: 10,
    minCutSize: 50,
    color: '#F2EDE4',
    ...overrides,
  }
}

describe('generateCandidates', () => {
  it('ranks the zero-offset start point best when the room divides evenly on it', () => {
    const candidates = generateCandidates(rectangleContour(4000, 4000), [], tile(), straight)
    expect(candidates[0].result.cutGroups).toEqual([])
    expect(candidates[0].pattern.startPoint).toEqual({ x: 0, y: 0 })
    // every other start offset reintroduces edge cuts against the fixed room boundary
    expect(candidates[0].score).toBeLessThan(candidates[1].score)
  })

  it('produces several distinct candidates for a room that forces cuts, the best one first', () => {
    const candidates = generateCandidates(rectangleContour(4500, 3200), [], tile(), straight)
    expect(candidates.length).toBeGreaterThan(1)
    const minScore = Math.min(...candidates.map((c) => c.score))
    expect(candidates[0].score).toBe(minScore)
    expect(candidates[0].tags).toContain('Recommandé')
    // exactly one candidate carries the top score (no ties for this room/material)
    expect(candidates.filter((c) => c.score === minScore)).toHaveLength(1)
  })

  it('tags candidates with what they are each best at, up to 7 by default', () => {
    const candidates = generateCandidates(rectangleContour(4500, 3200), [], tile(), straight)
    expect(candidates.length).toBeLessThanOrEqual(7)
    expect(candidates.length).toBeGreaterThanOrEqual(5)
    // every returned candidate earned at least one distinguishing tag (or is a score-based filler)
    const allTags = new Set(candidates.flatMap((c) => c.tags))
    expect(allTags.has('Recommandé')).toBe(true)
    // a genuinely varied room should surface more than just one kind of "best"
    expect(allTags.size).toBeGreaterThan(1)
  })

  it('caps the number of returned candidates', () => {
    const candidates = generateCandidates(rectangleContour(4500, 3200), [], tile(), straight, 2)
    expect(candidates.length).toBeLessThanOrEqual(2)
  })

  it('only tries one orientation for the diagonal pattern', () => {
    const diagonal: PatternSpec = { ...straight, pattern: 'diagonal' }
    const candidates = generateCandidates(rectangleContour(4500, 3200), [], tile(), diagonal, 100)
    expect(candidates.every((c) => c.pattern.orientationDeg === diagonal.orientationDeg)).toBe(true)
  })

  it('prefers a centered layout (symmetric edge cuts) over a flush one-sided cut, on a real 78cm wall with 60x30 tiles', () => {
    // Mur de 78cm de large, carreaux 60x30 — un carreau entier tient, il reste 18cm :
    // soit une coupe de 18cm d'un seul côté (flush), soit deux coupes de 9cm symétriques
    // (quelle que soit l'orientation choisie pour y arriver).
    const wallMaterial: MaterialSpec = tile({ unitWidth: 600, unitLength: 300 })
    const wall = rectangleContour(780, 2400)
    const candidates = generateCandidates(wall, [], wallMaterial, straight, 10)

    const best = candidates[0]
    expect(best.centered).toBe(true)
    // aucune coupe de 18cm d'un seul côté : chaque groupe de découpe fait ~9cm sur l'axe concerné
    for (const g of best.result.cutGroups) {
      expect(g.width === 90 || g.length === 90).toBe(true)
      expect(g.width).not.toBe(180)
      expect(g.length).not.toBe(180)
    }

    // le flush (une seule coupe de 180mm par rangée, asymétrique) doit être moins bien classé
    const flush = candidates.find((c) => c.pattern.startPoint?.x === 0 && c.pattern.startPoint?.y === 0)
    expect(flush).toBeDefined()
    expect(flush!.result.cutGroups.some((g) => g.width === 180 || g.length === 180)).toBe(true)
    expect(flush!.score).toBeGreaterThan(best.score)
  })
})
