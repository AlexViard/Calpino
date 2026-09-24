import { describe, expect, it } from 'vitest'
import { buildWallShape, contourToFloorShape, mmToM, toWorld, wallBasis, wallFragmentShape } from './geometry3d'

describe('geometry3d', () => {
  it('converts mm to meters', () => {
    expect(mmToM(4000)).toBe(4)
  })

  it('maps a room point to world space with y=0', () => {
    const world = toWorld({ x: 1000, y: 2000 })
    expect(world.x).toBe(1)
    expect(world.y).toBe(0)
    expect(world.z).toBe(2)
  })

  it('builds an orthonormal basis for a horizontal wall', () => {
    const basis = wallBasis({ x: 0, y: 0 }, { x: 4000, y: 0 })
    expect(basis.length).toBeCloseTo(4)
    expect(basis.dir.x).toBeCloseTo(1)
    expect(basis.dir.z).toBeCloseTo(0)
    expect(basis.up.y).toBe(1)
    // normal must be perpendicular to both dir and up
    expect(basis.normal.dot(basis.dir)).toBeCloseTo(0)
    expect(basis.normal.dot(basis.up)).toBeCloseTo(0)
  })

  it('cuts one hole per door in a wall shape', () => {
    const shape = buildWallShape(4, 2.5, [{ start: 1, end: 1.9, height: 2.1 }])
    expect(shape.holes).toHaveLength(1)
    const points = shape.holes[0].getPoints()
    const xs = points.map((p) => p.x)
    expect(Math.min(...xs)).toBeCloseTo(1)
    expect(Math.max(...xs)).toBeCloseTo(1.9)
  })

  it('builds a closed floor shape from a contour', () => {
    const shape = contourToFloorShape([
      { x: 0, y: 0 },
      { x: 4000, y: 0 },
      { x: 4000, y: 3000 },
      { x: 0, y: 3000 },
    ])
    const points = shape.getPoints()
    const xs = points.map((p) => p.x)
    const ys = points.map((p) => p.y)
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(4)
    expect(Math.max(...ys) - Math.min(...ys)).toBeCloseTo(3)
  })

  it('offsets a wall fragment shape vertically by heightOffsetM', () => {
    const shape = wallFragmentShape(
      [
        { x: 0, y: 0 },
        { x: 1000, y: 0 },
        { x: 1000, y: 600 },
        { x: 0, y: 600 },
      ],
      0.9,
    )
    const ys = shape.getPoints().map((p) => p.y)
    expect(Math.min(...ys)).toBeCloseTo(0.9)
    expect(Math.max(...ys)).toBeCloseTo(1.5)
  })
})
