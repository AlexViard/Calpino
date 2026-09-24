import { describe, expect, it } from 'vitest'
import { rectangleContour } from './geometry'
import { closingEdge, contourToSegments, segmentsToContour } from './segments'

describe('segments', () => {
  it('builds a rectangle from three walls, leaving the fourth implicit', () => {
    const contour = segmentsToContour([
      { id: '1', length: 4000, turnDeg: 0 },
      { id: '2', length: 3000, turnDeg: 90 },
      { id: '3', length: 4000, turnDeg: 90 },
    ])
    const expected = [
      { x: 0, y: 0 },
      { x: 4000, y: 0 },
      { x: 4000, y: 3000 },
      { x: 0, y: 3000 },
    ]
    expected.forEach((p, i) => {
      expect(contour[i].x).toBeCloseTo(p.x)
      expect(contour[i].y).toBeCloseTo(p.y)
    })
    expect(closingEdge(contour).length).toBeCloseTo(3000)
  })

  it('round-trips a rectangle contour through contourToSegments/segmentsToContour', () => {
    const original = rectangleContour(4000, 3000)
    const segments = contourToSegments(original)
    expect(segments).toHaveLength(3)
    const rebuilt = segmentsToContour(segments)
    for (let i = 0; i < original.length; i++) {
      expect(rebuilt[i].x).toBeCloseTo(original[i].x)
      expect(rebuilt[i].y).toBeCloseTo(original[i].y)
    }
  })

  it('round-trips an L-shaped contour', () => {
    const original = [
      { x: 0, y: 0 },
      { x: 4000, y: 0 },
      { x: 4000, y: 2000 },
      { x: 2000, y: 2000 },
      { x: 2000, y: 4000 },
      { x: 0, y: 4000 },
    ]
    const segments = contourToSegments(original)
    expect(segments).toHaveLength(5)
    const rebuilt = segmentsToContour(segments)
    for (let i = 0; i < original.length; i++) {
      expect(rebuilt[i].x).toBeCloseTo(original[i].x)
      expect(rebuilt[i].y).toBeCloseTo(original[i].y)
    }
    expect(closingEdge(rebuilt).length).toBeCloseTo(4000)
  })

  it('reports a zero-length closing edge once the drawn segments already return to the origin', () => {
    const contour = segmentsToContour([
      { id: '1', length: 1000, turnDeg: 0 },
      { id: '2', length: 1000, turnDeg: 90 },
      { id: '3', length: 1000, turnDeg: 90 },
      { id: '4', length: 1000, turnDeg: 90 },
    ])
    expect(closingEdge(contour).length).toBeCloseTo(0)
  })
})
