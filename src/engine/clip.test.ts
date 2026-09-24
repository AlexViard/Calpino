import { describe, expect, it } from 'vitest'
import { difference, intersection, outerRingsAsPoints, ringToPoints, toPolygon } from './clip'

describe('clip', () => {
  it('round-trips points through toPolygon/ringToPoints', () => {
    const points = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
      { x: 0, y: 10 },
    ]
    const polygon = toPolygon(points)
    expect(ringToPoints(polygon[0])).toEqual(points)
  })

  it('intersects two overlapping squares', () => {
    const a = toPolygon([
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
      { x: 0, y: 10 },
    ])
    const b = toPolygon([
      { x: 5, y: 5 },
      { x: 15, y: 5 },
      { x: 15, y: 15 },
      { x: 5, y: 15 },
    ])
    const result = intersection(a, b)
    const [fragment] = outerRingsAsPoints(result)
    expect(fragment).toHaveLength(4)
    const xs = fragment.map((p) => p.x)
    const ys = fragment.map((p) => p.y)
    expect(Math.min(...xs)).toBe(5)
    expect(Math.max(...xs)).toBe(10)
    expect(Math.min(...ys)).toBe(5)
    expect(Math.max(...ys)).toBe(10)
  })

  it('subtracts a hole from a square', () => {
    const outer = toPolygon([
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
      { x: 0, y: 10 },
    ])
    const hole = toPolygon([
      { x: 2, y: 2 },
      { x: 4, y: 2 },
      { x: 4, y: 4 },
      { x: 2, y: 4 },
    ])
    const result = difference(outer, hole)
    expect(result).toHaveLength(1)
    // one outer ring + one hole ring
    expect(result[0]).toHaveLength(2)
  })
})
