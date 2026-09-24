import { signedArea } from '@/lib/geometry'
import type { Point } from '@/types/project'

function lineIntersection(p1: Point, p2: Point, p3: Point, p4: Point): Point | null {
  const d1x = p2.x - p1.x
  const d1y = p2.y - p1.y
  const d2x = p4.x - p3.x
  const d2y = p4.y - p3.y
  const denom = d1x * d2y - d1y * d2x
  if (Math.abs(denom) < 1e-9) return null
  const t = ((p3.x - p1.x) * d2y - (p3.y - p1.y) * d2x) / denom
  return { x: p1.x + t * d1x, y: p1.y + t * d1y }
}

/**
 * Rétrécit un polygone simple d'une distance donnée (mitre join), vers l'intérieur.
 * Utilisé pour le jeu de dilatation périphérique du parquet. Suppose un polygone
 * simple (non auto-intersecté) — valable pour les pièces rectangulaires ou en L
 * de la V1 ; un décalage plus grand que la profondeur d'un angle rentrant peut
 * produire un résultat auto-intersecté, non géré ici.
 */
export function insetPolygon(points: Point[], distance: number): Point[] {
  if (distance === 0 || points.length < 3) return points
  const n = points.length
  const inward = signedArea(points) >= 0 ? 1 : -1

  const offsetEdges = points.map((a, i) => {
    const b = points[(i + 1) % n]
    const dx = b.x - a.x
    const dy = b.y - a.y
    const len = Math.hypot(dx, dy)
    const nx = (inward * -dy * distance) / len
    const ny = (inward * dx * distance) / len
    return {
      a: { x: a.x + nx, y: a.y + ny },
      b: { x: b.x + nx, y: b.y + ny },
    }
  })

  return points.map((_, i) => {
    const prev = offsetEdges[(i - 1 + n) % n]
    const curr = offsetEdges[i]
    return lineIntersection(prev.a, prev.b, curr.a, curr.b) ?? curr.a
  })
}
