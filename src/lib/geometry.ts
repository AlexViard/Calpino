import type { Point } from '@/types/project'

/** Rectangle en mm, coin origine (0,0), sens horaire. */
export function rectangleContour(width: number, length: number): Point[] {
  return [
    { x: 0, y: 0 },
    { x: width, y: 0 },
    { x: width, y: length },
    { x: 0, y: length },
  ]
}

/** Boîte englobante d'un contour — exact pour un rectangle, approximatif sinon. */
export function rectangleSize(contour: Point[]): { width: number; length: number } {
  const xs = contour.map((p) => p.x)
  const ys = contour.map((p) => p.y)
  return {
    width: Math.max(...xs) - Math.min(...xs),
    length: Math.max(...ys) - Math.min(...ys),
  }
}

export interface BoundingBox {
  minX: number
  minY: number
  maxX: number
  maxY: number
}

export function boundingBox(points: Point[]): BoundingBox {
  const xs = points.map((p) => p.x)
  const ys = points.map((p) => p.y)
  return { minX: Math.min(...xs), minY: Math.min(...ys), maxX: Math.max(...xs), maxY: Math.max(...ys) }
}

/** Aire signée (positive = sens trigonométrique, négative = sens horaire). */
export function signedArea(points: Point[]): number {
  let sum = 0
  for (let i = 0; i < points.length; i++) {
    const a = points[i]
    const b = points[(i + 1) % points.length]
    sum += a.x * b.y - b.x * a.y
  }
  return sum / 2
}

export function polygonArea(points: Point[]): number {
  return Math.abs(signedArea(points))
}

export function addPoints(a: Point, b: Point): Point {
  return { x: a.x + b.x, y: a.y + b.y }
}

export function subPoints(a: Point, b: Point): Point {
  return { x: a.x - b.x, y: a.y - b.y }
}

export function rotatePoint(p: Point, angleDeg: number): Point {
  const rad = (angleDeg * Math.PI) / 180
  const cos = Math.cos(rad)
  const sin = Math.sin(rad)
  return { x: p.x * cos - p.y * sin, y: p.x * sin + p.y * cos }
}
