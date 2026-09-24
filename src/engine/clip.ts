import polygonClipping from 'polygon-clipping'
import type { Point } from '@/types/project'

export type Geom = polygonClipping.Polygon | polygonClipping.MultiPolygon

export function toPolygon(points: Point[]): polygonClipping.Polygon {
  const ring: polygonClipping.Ring = points.map((p) => [p.x, p.y])
  const [fx, fy] = ring[0]
  const [lx, ly] = ring[ring.length - 1]
  if (fx !== lx || fy !== ly) ring.push([fx, fy])
  return [ring]
}

/** Convertit un ring polygon-clipping en points, en retirant le point de fermeture dupliqué. */
export function ringToPoints(ring: polygonClipping.Ring): Point[] {
  const points = ring.map(([x, y]) => ({ x, y }))
  const first = points[0]
  const last = points[points.length - 1]
  if (points.length > 1 && first.x === last.x && first.y === last.y) points.pop()
  return points
}

/** Anneaux extérieurs (sans les trous) de chaque polygone d'un MultiPolygon, en points. */
export function outerRingsAsPoints(multiPolygon: polygonClipping.MultiPolygon): Point[][] {
  return multiPolygon.map((polygon) => ringToPoints(polygon[0]))
}

export const intersection = polygonClipping.intersection
export const difference = polygonClipping.difference
export const union = polygonClipping.union
