import { describe, expect, it } from 'vitest'
import { addPoints, boundingBox, polygonArea, rectangleContour, rectangleSize, rotatePoint, signedArea } from './geometry'

describe('geometry', () => {
  it('builds a rectangle contour and recovers its size', () => {
    const contour = rectangleContour(4000, 3000)
    expect(contour).toHaveLength(4)
    expect(rectangleSize(contour)).toEqual({ width: 4000, length: 3000 })
  })

  it('computes a bounding box', () => {
    expect(boundingBox(rectangleContour(4000, 3000))).toEqual({ minX: 0, minY: 0, maxX: 4000, maxY: 3000 })
  })

  it('computes polygon area for a rectangle regardless of winding', () => {
    const contour = rectangleContour(4000, 3000)
    expect(polygonArea(contour)).toBe(12_000_000)
    expect(polygonArea([...contour].reverse())).toBe(12_000_000)
  })

  it('signed area sign flips with winding order', () => {
    const contour = rectangleContour(4000, 3000)
    expect(Math.sign(signedArea(contour))).toBe(-Math.sign(signedArea([...contour].reverse())))
  })

  it('rotates a point by 90 degrees', () => {
    const rotated = rotatePoint({ x: 10, y: 0 }, 90)
    expect(rotated.x).toBeCloseTo(0)
    expect(rotated.y).toBeCloseTo(10)
  })

  it('adds points', () => {
    expect(addPoints({ x: 1, y: 2 }, { x: 3, y: 4 })).toEqual({ x: 4, y: 6 })
  })
})
