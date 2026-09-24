import { boundingBox } from '@/lib/geometry'
import type { Obstacle, Point } from '@/types/project'
import type { LayoutResult } from './layout'

function pointsToPath(points: Point[]): string {
  return `M ${points.map((p) => `${p.x},${p.y}`).join(' L ')} Z`
}

export interface DebugSvgOptions {
  padding?: number
  strokeWidth?: number
}

/** Rendu SVG minimal d'un calepinage — outil de debug interne, base de la future vue 2D (Lot 3). */
export function layoutToSvg(
  contour: Point[],
  obstacles: Obstacle[],
  result: LayoutResult,
  { padding = 50, strokeWidth = 4 }: DebugSvgOptions = {},
): string {
  const box = boundingBox(contour)
  const width = box.maxX - box.minX + padding * 2
  const height = box.maxY - box.minY + padding * 2
  const viewBox = `${box.minX - padding} ${box.minY - padding} ${width} ${height}`

  const tiles = result.fragments
    .map(
      (f) =>
        `<path d="${pointsToPath(f.corners)}" fill="${f.kind === 'full' ? '#EAC3AA' : '#C1633C'}" stroke="#431D11" stroke-width="${strokeWidth}" />`,
    )
    .join('\n')

  const obstaclePaths = obstacles
    .map((o) => `<path d="${pointsToPath(o.polygon)}" fill="#231F1A" fill-opacity="0.6" />`)
    .join('\n')

  const outline = `<path d="${pointsToPath(contour)}" fill="none" stroke="#16130F" stroke-width="${strokeWidth * 2}" />`

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">
    <rect x="${box.minX - padding}" y="${box.minY - padding}" width="${width}" height="${height}" fill="#FBFAF8" />
    ${tiles}
    ${obstaclePaths}
    ${outline}
  </svg>`
}
