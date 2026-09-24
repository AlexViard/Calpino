import { describe, expect, it } from 'vitest'
import { rectangleContour } from '@/lib/geometry'
import type { MaterialSpec, PatternSpec } from '@/types/project'
import { generateGrid } from './grid'

const tileMaterial: MaterialSpec = {
  type: 'tile',
  unitWidth: 1000,
  unitLength: 1000,
  groutWidth: 0,
  expansionGap: 0,
  wasteMarginPct: 10,
  minCutSize: 50,
  color: '#F2EDE4',
}

const straight: PatternSpec = { pattern: 'straight', brickOffsetPct: 50, orientationDeg: 0, startPoint: { x: 0, y: 0 } }

describe('generateGrid', () => {
  it('places a straight grid aligned on the start point, with margin cells around the room', () => {
    const cells = generateGrid(rectangleContour(3000, 2000), tileMaterial, straight)
    const origin = cells.find((c) => c.i === 0 && c.j === 0)
    expect(origin?.corners).toEqual([
      { x: 0, y: 0 },
      { x: 1000, y: 0 },
      { x: 1000, y: 1000 },
      { x: 0, y: 1000 },
    ])
    const far = cells.find((c) => c.i === 2 && c.j === 1)
    expect(far?.corners).toEqual([
      { x: 2000, y: 1000 },
      { x: 3000, y: 1000 },
      { x: 3000, y: 2000 },
      { x: 2000, y: 2000 },
    ])
    // one full pitch of margin beyond the room on every side
    expect(cells.some((c) => c.i === -1)).toBe(true)
    expect(cells.some((c) => c.i === 3)).toBe(true)
  })

  it('adds a grout gap to the pitch for tiles, but not the drawn tile size', () => {
    const grouted: MaterialSpec = { ...tileMaterial, groutWidth: 10 }
    const cells = generateGrid(rectangleContour(3000, 2000), grouted, straight)
    const cell = cells.find((c) => c.i === 1 && c.j === 0)!
    expect(cell.corners[0]).toEqual({ x: 1010, y: 0 })
    expect(cell.corners[1].x - cell.corners[0].x).toBe(1000)
  })

  it('offsets alternating rows for the brick pattern', () => {
    const brick: PatternSpec = { ...straight, pattern: 'brick', brickOffsetPct: 50 }
    const cells = generateGrid(rectangleContour(3000, 2000), tileMaterial, brick)
    const evenRow = cells.find((c) => c.i === 0 && c.j === 0)!
    const oddRow = cells.find((c) => c.i === 0 && c.j === 1)!
    expect(oddRow.corners[0].x - evenRow.corners[0].x).toBe(500)
  })

  it('rotates the grid around the start point for the diagonal pattern', () => {
    const diagonal: PatternSpec = { ...straight, pattern: 'diagonal', startPoint: { x: 1500, y: 1000 } }
    const cells = generateGrid(rectangleContour(3000, 2000), tileMaterial, diagonal)
    const originCell = cells.find((c) => c.i === 0 && c.j === 0)!
    // the local (0,0) corner of cell (0,0) always maps back to the start point, whatever the rotation
    expect(originCell.corners[0].x).toBeCloseTo(1500)
    expect(originCell.corners[0].y).toBeCloseTo(1000)
    // a 45° rotation should tilt the next corner off-axis
    expect(originCell.corners[1].x).not.toBeCloseTo(originCell.corners[0].x + 1000)
  })
})
