import type polygonClipping from 'polygon-clipping'
import { boundingBox, polygonArea, rotatePoint, subPoints } from '@/lib/geometry'
import type { MaterialSpec, Obstacle, PatternSpec, Point } from '@/types/project'
import { difference, intersection, outerRingsAsPoints, toPolygon } from './clip'
import { generateGrid, gridStart, totalRotationDeg } from './grid'
import { insetPolygon } from './inset'

export interface TileFragment {
  /** Identifie le carreau théorique d'origine — plusieurs fragments peuvent partager le même id
   * si un obstacle a coupé un carreau en plusieurs morceaux. */
  cellId: string
  corners: Point[]
  kind: 'full' | 'cut'
  /** Dimensions de la découpe dans le repère du carreau (non tourné), mm, uniquement si kind === 'cut'. */
  cutSize?: { width: number; length: number }
}

export interface CutGroup {
  width: number
  length: number
  count: number
  belowMinCut: boolean
}

export interface LayoutResult {
  fragments: TileFragment[]
  fullCount: number
  cutGroups: CutGroup[]
  usableAreaMm2: number
  coveredAreaMm2: number
  tilesToBuy: number
  minCutViolationCount: number
}

const FULL_TILE_AREA_RATIO = 0.999

export function computeUsableArea(
  contour: Point[],
  obstacles: Obstacle[],
  material: MaterialSpec,
): polygonClipping.MultiPolygon {
  const base = material.type === 'flooring' && material.expansionGap > 0 ? insetPolygon(contour, material.expansionGap) : contour
  const excluded = obstacles.filter((o) => o.mode === 'exclude').map((o) => toPolygon(o.polygon))
  const baseGeom = toPolygon(base)
  return excluded.length > 0 ? difference(baseGeom, ...excluded) : [baseGeom]
}

export function computeLayout(
  contour: Point[],
  obstacles: Obstacle[],
  material: MaterialSpec,
  pattern: PatternSpec,
): LayoutResult {
  const usableGeom = computeUsableArea(contour, obstacles, material)
  const usableAreaMm2 = outerRingsAsPoints(usableGeom).reduce((sum, ring) => sum + polygonArea(ring), 0)

  const start = gridStart(pattern)
  const rotation = totalRotationDeg(pattern)
  const nominalTileArea = material.unitWidth * material.unitLength

  const cells = generateGrid(contour, material, pattern)
  const fragments: TileFragment[] = []

  for (const cell of cells) {
    const clipped = intersection(toPolygon(cell.corners), usableGeom)
    const pieces = outerRingsAsPoints(clipped)
    for (const [index, piece] of pieces.entries()) {
      const area = polygonArea(piece)
      if (area < 1) continue // fragment infinitésimal, artefact de clipping à ignorer

      const isFull = area >= nominalTileArea * FULL_TILE_AREA_RATIO
      const cellId = `${cell.i}-${cell.j}${pieces.length > 1 ? `-${index}` : ''}`

      if (isFull) {
        fragments.push({ cellId, corners: piece, kind: 'full' })
        continue
      }

      const localPoints = piece.map((p) => rotatePoint(subPoints(p, start), -rotation))
      const box = boundingBox(localPoints)
      const cutSize = {
        width: Math.round(box.maxX - box.minX),
        length: Math.round(box.maxY - box.minY),
      }
      fragments.push({ cellId, corners: piece, kind: 'cut', cutSize })
    }
  }

  const fullCount = fragments.filter((f) => f.kind === 'full').length
  const cutGroups = groupCuts(fragments, material)
  const coveredAreaMm2 = fragments.reduce((sum, f) => sum + polygonArea(f.corners), 0)
  const consumedTiles = fullCount + cutGroups.reduce((sum, g) => sum + g.count, 0)
  const tilesToBuy = Math.ceil(consumedTiles * (1 + material.wasteMarginPct / 100))
  const minCutViolationCount = cutGroups.filter((g) => g.belowMinCut).reduce((sum, g) => sum + g.count, 0)

  return { fragments, fullCount, cutGroups, usableAreaMm2, coveredAreaMm2, tilesToBuy, minCutViolationCount }
}

function groupCuts(fragments: TileFragment[], material: MaterialSpec): CutGroup[] {
  const groups = new Map<string, CutGroup>()
  for (const fragment of fragments) {
    if (fragment.kind !== 'cut' || !fragment.cutSize) continue
    const { width, length } = fragment.cutSize
    const key = `${width}x${length}`
    const wasCutWidth = width < material.unitWidth - 0.5
    const wasCutLength = length < material.unitLength - 0.5
    const belowMinCut = (wasCutWidth && width < material.minCutSize) || (wasCutLength && length < material.minCutSize)
    const existing = groups.get(key)
    if (existing) existing.count += 1
    else groups.set(key, { width, length, count: 1, belowMinCut })
  }
  return [...groups.values()].sort((a, b) => b.width * b.length - a.width * a.length)
}
