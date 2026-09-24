import { describe, expect, it } from 'vitest'
import { boundingBox, polygonArea, rectangleContour } from '@/lib/geometry'
import { insetPolygon } from './inset'

describe('insetPolygon', () => {
  it('shrinks a rectangle inward by the given distance on every side', () => {
    const contour = rectangleContour(4000, 3000)
    const inset = insetPolygon(contour, 10)
    const box = boundingBox(inset)
    expect(box.minX).toBeCloseTo(10)
    expect(box.minY).toBeCloseTo(10)
    expect(box.maxX).toBeCloseTo(3990)
    expect(box.maxY).toBeCloseTo(2990)
    expect(polygonArea(inset)).toBeCloseTo((4000 - 20) * (3000 - 20))
  })

  it('shrinks regardless of winding order', () => {
    const contour = [...rectangleContour(4000, 3000)].reverse()
    const inset = insetPolygon(contour, 10)
    expect(polygonArea(inset)).toBeCloseTo((4000 - 20) * (3000 - 20))
  })

  it('returns the same points when distance is zero', () => {
    const contour = rectangleContour(4000, 3000)
    expect(insetPolygon(contour, 0)).toEqual(contour)
  })
})
