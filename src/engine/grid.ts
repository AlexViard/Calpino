import { addPoints, boundingBox, rotatePoint, subPoints } from '@/lib/geometry'
import type { MaterialSpec, PatternSpec, Point } from '@/types/project'

export interface GridCell {
  i: number
  j: number
  /** Coin du carreau en repère surface (après rotation et décalage du point de départ). */
  corners: Point[]
}

export function gridPitch(material: MaterialSpec): { pitchX: number; pitchY: number } {
  const gap = material.type === 'tile' ? material.groutWidth : 0
  return { pitchX: material.unitWidth + gap, pitchY: material.unitLength + gap }
}

export function totalRotationDeg(pattern: PatternSpec): number {
  return pattern.orientationDeg + (pattern.pattern === 'diagonal' ? 45 : 0)
}

export function gridStart(pattern: PatternSpec): Point {
  return pattern.startPoint ?? { x: 0, y: 0 }
}

/**
 * Génère les carreaux théoriques (non découpés) couvrant le contour donné,
 * selon le motif de pose. Le contour est ramené dans le repère de la grille
 * (translation par le point de départ puis rotation inverse) pour calculer
 * l'étendue à couvrir, motif droit/quinconce/diagonal appliqué de façon
 * uniforme, puis chaque carreau est replacé en repère surface.
 */
export function generateGrid(contour: Point[], material: MaterialSpec, pattern: PatternSpec): GridCell[] {
  const start = gridStart(pattern)
  const rotation = totalRotationDeg(pattern)
  const { pitchX, pitchY } = gridPitch(material)

  const gridSpaceContour = contour.map((p) => rotatePoint(subPoints(p, start), -rotation))
  const box = boundingBox(gridSpaceContour)

  const iMin = Math.floor(box.minX / pitchX) - 1
  const iMax = Math.ceil(box.maxX / pitchX) + 1
  const jMin = Math.floor(box.minY / pitchY) - 1
  const jMax = Math.ceil(box.maxY / pitchY) + 1

  const cells: GridCell[] = []
  for (let j = jMin; j <= jMax; j++) {
    const rowOffset = pattern.pattern === 'brick' && Math.abs(j % 2) === 1 ? (pattern.brickOffsetPct / 100) * material.unitWidth : 0
    for (let i = iMin; i <= iMax; i++) {
      const x0 = i * pitchX + rowOffset
      const y0 = j * pitchY
      const localCorners: Point[] = [
        { x: x0, y: y0 },
        { x: x0 + material.unitWidth, y: y0 },
        { x: x0 + material.unitWidth, y: y0 + material.unitLength },
        { x: x0, y: y0 + material.unitLength },
      ]
      const corners = localCorners.map((p) => addPoints(rotatePoint(p, rotation), start))
      cells.push({ i, j, corners })
    }
  }
  return cells
}
