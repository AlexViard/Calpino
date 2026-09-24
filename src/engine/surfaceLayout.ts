import { rectangleContour } from '@/lib/geometry'
import type { Obstacle, Point, Room, Surface } from '@/types/project'
import { computeLayout, type LayoutResult } from './layout'

/**
 * Contour local d'une surface : le contour réel de la pièce pour le sol, ou le
 * rectangle propre du mur (longueur du mur × hauteur de pose) pour un mur/crédence.
 */
export function getSurfaceContour(surface: Surface, room: Room): Point[] | null {
  if (surface.type === 'floor') return room.contour

  if (surface.segmentIndex === undefined || !surface.heightRange) return null
  const start = room.contour[surface.segmentIndex % room.contour.length]
  const end = room.contour[(surface.segmentIndex + 1) % room.contour.length]
  if (!start || !end) return null
  const wallLength = Math.hypot(end.x - start.x, end.y - start.y)
  const heightSpan = surface.heightRange.to - surface.heightRange.from
  if (wallLength <= 0 || heightSpan <= 0) return null
  return rectangleContour(wallLength, heightSpan)
}

export function getSurfaceObstacles(surface: Surface, room: Room): Obstacle[] {
  return surface.type === 'floor' ? room.obstacles : []
}

/**
 * Calcule le calepinage d'une surface quelconque : le sol utilise le contour réel de
 * la pièce (avec obstacles) ; un mur/crédence est calepiné sur son propre rectangle
 * local, sans les obstacles de la pièce.
 */
export function computeSurfaceLayout(surface: Surface, room: Room): LayoutResult | null {
  const contour = getSurfaceContour(surface, room)
  if (!contour) return null
  return computeLayout(contour, getSurfaceObstacles(surface, room), surface.material, surface.pattern)
}
