import type { Point } from '@/types/project'

export interface WallSegmentInput {
  id: string
  /** mm */
  length: number
  /** degrés, relatif au cap du mur précédent (0 pour le tout premier mur). */
  turnDeg: number
}

/**
 * Construit le contour à partir de murs saisis un par un (longueur + angle relatif).
 * Le dernier mur qui referme la pièce n'est jamais saisi explicitement : c'est
 * simplement l'arête implicite entre le dernier point et l'origine, comme pour
 * tout contour de ce projet.
 */
export function segmentsToContour(segments: WallSegmentInput[], startHeadingDeg = 0): Point[] {
  const points: Point[] = [{ x: 0, y: 0 }]
  let heading = startHeadingDeg
  for (const segment of segments) {
    heading += segment.turnDeg
    const rad = (heading * Math.PI) / 180
    const prev = points[points.length - 1]
    points.push({ x: prev.x + segment.length * Math.cos(rad), y: prev.y + segment.length * Math.sin(rad) })
  }
  return points
}

/** Inverse de segmentsToContour — dérive les murs éditables depuis un contour existant. */
export function contourToSegments(contour: Point[]): WallSegmentInput[] {
  const segments: WallSegmentInput[] = []
  let heading = 0
  for (let i = 1; i < contour.length; i++) {
    const a = contour[i - 1]
    const b = contour[i]
    const dx = b.x - a.x
    const dy = b.y - a.y
    const length = Math.hypot(dx, dy)
    const newHeading = (Math.atan2(dy, dx) * 180) / Math.PI
    const turnDeg = normalizeAngle(newHeading - heading)
    segments.push({ id: `seg-${i}`, length, turnDeg })
    heading = newHeading
  }
  return segments
}

/** Longueur et remplissage de l'arête implicite qui referme la pièce. */
export function closingEdge(contour: Point[]): { length: number } {
  if (contour.length < 2) return { length: 0 }
  const last = contour[contour.length - 1]
  const first = contour[0]
  return { length: Math.hypot(first.x - last.x, first.y - last.y) }
}

function normalizeAngle(deg: number): number {
  let a = deg % 360
  if (a > 180) a -= 360
  if (a < -180) a += 360
  return a
}
