import { describe, expect, it } from 'vitest'
import { rectangleContour } from '@/lib/geometry'
import type { MaterialSpec, Obstacle, PatternSpec } from '@/types/project'
import { computeLayout } from './layout'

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

describe('computeLayout', () => {
  it('tiles a room that divides evenly with only full tiles', () => {
    const result = computeLayout(rectangleContour(4000, 4000), [], tile(), straight)
    expect(result.fullCount).toBe(16)
    expect(result.cutGroups).toEqual([])
    expect(result.usableAreaMm2).toBe(16_000_000)
    expect(result.coveredAreaMm2).toBeCloseTo(16_000_000)
    expect(result.tilesToBuy).toBe(18) // ceil(16 * 1.1)
    expect(result.minCutViolationCount).toBe(0)
  })

  it('produces a single cut column when the room does not divide evenly', () => {
    const result = computeLayout(rectangleContour(2500, 1000), [], tile(), straight)
    expect(result.fullCount).toBe(2)
    expect(result.cutGroups).toEqual([{ width: 500, length: 1000, count: 1, belowMinCut: false }])
    expect(result.tilesToBuy).toBe(4) // ceil(3 * 1.1)
  })

  it('flags a cut piece thinner than the minimum cut size', () => {
    const result = computeLayout(rectangleContour(1050, 1000), [], tile({ minCutSize: 100 }), straight)
    expect(result.cutGroups).toEqual([{ width: 50, length: 1000, count: 1, belowMinCut: true }])
    expect(result.minCutViolationCount).toBe(1)
  })

  it('removes tiles fully covered by an excluded obstacle and shrinks the usable area', () => {
    const obstacle: Obstacle = {
      id: 'o1',
      label: 'Poteau',
      mode: 'exclude',
      polygon: [
        { x: 1000, y: 0 },
        { x: 2000, y: 0 },
        { x: 2000, y: 1000 },
        { x: 1000, y: 1000 },
      ],
    }
    const result = computeLayout(rectangleContour(3000, 1000), [obstacle], tile(), straight)
    expect(result.fullCount).toBe(2)
    expect(result.cutGroups).toEqual([])
    expect(result.usableAreaMm2).toBe(2_000_000)
    expect(result.tilesToBuy).toBe(3) // ceil(2 * 1.1)
  })

  it('keeps tiles under a countedIfRemovable obstacle instead of subtracting them', () => {
    const obstacle: Obstacle = {
      id: 'o1',
      label: 'Trappe démontable',
      mode: 'countedIfRemovable',
      polygon: [
        { x: 1000, y: 0 },
        { x: 2000, y: 0 },
        { x: 2000, y: 1000 },
        { x: 1000, y: 1000 },
      ],
    }
    const result = computeLayout(rectangleContour(3000, 1000), [obstacle], tile(), straight)
    expect(result.fullCount).toBe(3)
    expect(result.usableAreaMm2).toBe(3_000_000)
  })

  it('insets the usable area by the expansion gap for flooring, cutting every board', () => {
    const flooring = tile({ type: 'flooring', expansionGap: 100, wasteMarginPct: 0 })
    const result = computeLayout(rectangleContour(2000, 2000), [], flooring, straight)
    expect(result.fullCount).toBe(0)
    expect(result.cutGroups).toEqual([{ width: 900, length: 900, count: 4, belowMinCut: false }])
    expect(result.usableAreaMm2).toBe(1800 * 1800)
    expect(result.coveredAreaMm2).toBeCloseTo(1800 * 1800)
    expect(result.tilesToBuy).toBe(4)
  })

  it('tiles an L-shaped room correctly, skipping cells entirely outside the notch', () => {
    // A 4000×4000 square with its top-right 2000×2000 quadrant removed.
    const lShape = [
      { x: 0, y: 0 },
      { x: 4000, y: 0 },
      { x: 4000, y: 2000 },
      { x: 2000, y: 2000 },
      { x: 2000, y: 4000 },
      { x: 0, y: 4000 },
    ]
    const result = computeLayout(lShape, [], tile(), straight)
    expect(result.fullCount).toBe(12)
    expect(result.cutGroups).toEqual([])
    expect(result.usableAreaMm2).toBe(12_000_000)
    expect(result.tilesToBuy).toBe(14) // ceil(12 * 1.1)
  })

  it('adds the grout width to the tile pitch without shrinking the drawn tile', () => {
    const withoutGrout = computeLayout(rectangleContour(4000, 4000), [], tile(), straight)
    const withGrout = computeLayout(rectangleContour(4000, 4000), [], tile({ groutWidth: 10 }), straight)
    // same room, same tile size, but the grout eats into how many tiles fit before a cut is needed
    expect(withoutGrout.fullCount).toBe(16)
    expect(withGrout.fullCount).toBeLessThan(16)
  })
})
