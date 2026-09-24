import { boundingBox, rotatePoint } from '@/lib/geometry'
import type { MaterialSpec, Obstacle, PatternSpec, Point } from '@/types/project'
import { gridPitch, totalRotationDeg } from './grid'
import { computeLayout, type LayoutResult } from './layout'

export type CandidateTag = 'Recommandé' | 'Moins de découpes' | 'Plus simple' | 'Plus économique' | 'Plus esthétique'

export interface LayoutCandidate {
  pattern: PatternSpec
  result: LayoutResult
  /** Plus bas = meilleur (compromis global). */
  score: number
  /** Asymétrie des coupes de bordure, plus bas = plus symétrique (0-2, somme des deux axes). */
  asymmetryScore: number
  /** Coupes de bordure symétriques sur au moins un axe. */
  centered: boolean
  /** Ce que ce candidat a de particulièrement bon par rapport aux autres proposés — peut être vide. */
  tags: CandidateTag[]
}

function mod(value: number, modulus: number): number {
  return ((value % modulus) + modulus) % modulus
}

/**
 * Asymétrie des deux coupes de bordure le long d'un axe, normalisée par le pas de
 * pose (0 = coupes identiques des deux côtés, ~1 = une coupe quasi nulle d'un côté
 * contre une coupe presque pleine de l'autre). C'est cette valeur, pas le nombre
 * brut de découpes, qui reflète le rendu "planifié" recherché par un poseur — poser
 * la même coupe de 9cm sur chaque rangée est normal ; une coupe de 18cm d'un seul
 * côté a l'air d'un oubli.
 */
function edgeAsymmetry(offsetFromMin: number, span: number, pitch: number): number {
  const start = mod(offsetFromMin, pitch)
  const leftCut = start
  const rightCut = mod(span - start, pitch)
  return Math.abs(leftCut - rightCut) / pitch
}

function totalCutsOf(c: LayoutCandidate): number {
  return c.result.cutGroups.reduce((n, g) => n + g.count, 0)
}

function scoreLayout(result: LayoutResult, asymmetryScore: number): number {
  const totalCuts = result.cutGroups.reduce((n, g) => n + g.count, 0)
  return result.minCutViolationCount * 8 + asymmetryScore * 3 + result.tilesToBuy * 0.05 + totalCuts * 0.05
}

function signature(result: LayoutResult): string {
  const cuts = result.cutGroups
    .map((g) => `${g.width}x${g.length}x${g.count}`)
    .sort()
    .join(',')
  return `${result.fullCount}|${result.tilesToBuy}|${cuts}`
}

/** Marque chaque candidat des superlatifs qu'il remporte (le comparer aux autres, pas dans l'absolu). */
function tagCandidates(candidates: LayoutCandidate[]): void {
  if (candidates.length === 0) return
  const minScore = Math.min(...candidates.map((c) => c.score))
  const minCuts = Math.min(...candidates.map(totalCutsOf))
  const minGroups = Math.min(...candidates.map((c) => c.result.cutGroups.length))
  const minBuy = Math.min(...candidates.map((c) => c.result.tilesToBuy))
  const minAsymmetry = Math.min(...candidates.map((c) => c.asymmetryScore))

  for (const c of candidates) {
    const tags: CandidateTag[] = []
    if (c.score === minScore) tags.push('Recommandé')
    if (totalCutsOf(c) === minCuts) tags.push('Moins de découpes')
    if (c.result.cutGroups.length === minGroups) tags.push('Plus simple')
    if (c.result.tilesToBuy === minBuy) tags.push('Plus économique')
    if (c.asymmetryScore === minAsymmetry) tags.push('Plus esthétique')
    c.tags = tags
  }
}

/**
 * Explore un large éventail de points de départ plausibles — dont des points
 * centrés qui répartissent les coupes de bordure symétriquement — et, pour les
 * motifs droit/quinconce, deux orientations. Chaque candidat est comparé aux
 * autres pour repérer ce qu'il a de particulièrement bon (moins de découpes, plus
 * simple à poser, plus économique, plus esthétique) ; les candidats qui ne
 * remportent rien de particulier complètent la liste par leur score global. Le
 * calcul reste purement géométrique — le choix éditorial entre plusieurs bons
 * candidats revient à l'IA (Lot 8), pas à cette fonction.
 */
export function generateCandidates(
  contour: Point[],
  obstacles: Obstacle[],
  material: MaterialSpec,
  basePattern: PatternSpec,
  maxCandidates = 7,
): LayoutCandidate[] {
  const { pitchX, pitchY } = gridPitch(material)
  const orientationDeltas = basePattern.pattern === 'diagonal' ? [0] : [0, 90]
  const fractions = [0.25, 0.5, 0.75]

  const seen = new Set<string>()
  const candidates: LayoutCandidate[] = []

  for (const delta of orientationDeltas) {
    const orientationDeg = basePattern.orientationDeg + delta
    const rotation = totalRotationDeg({ ...basePattern, orientationDeg })

    // Repère de la grille (avant rotation) : le contour y est toujours axé sur X/Y,
    // ce qui permet de calculer un centrage correct quelle que soit l'orientation.
    const box = boundingBox(contour.map((p) => rotatePoint(p, -rotation)))
    const spanX = box.maxX - box.minX
    const spanY = box.maxY - box.minY
    const centerX = mod(spanX, pitchX) / 2
    const centerY = mod(spanY, pitchY) / 2

    const localOffsets: Point[] = [
      { x: 0, y: 0 },
      ...fractions.map((f) => ({ x: f * pitchX, y: 0 })),
      ...fractions.map((f) => ({ x: 0, y: f * pitchY })),
      { x: centerX, y: 0 },
      { x: 0, y: centerY },
      { x: centerX, y: centerY },
    ]

    for (const local of localOffsets) {
      const startPoint = rotatePoint({ x: box.minX + local.x, y: box.minY + local.y }, rotation)
      const pattern: PatternSpec = { ...basePattern, orientationDeg, startPoint }
      const result = computeLayout(contour, obstacles, material, pattern)
      const sig = signature(result)
      if (seen.has(sig)) continue
      seen.add(sig)

      const asymmetryScore = edgeAsymmetry(local.x, spanX, pitchX) + edgeAsymmetry(local.y, spanY, pitchY)
      candidates.push({
        pattern,
        result,
        score: scoreLayout(result, asymmetryScore),
        asymmetryScore,
        centered: asymmetryScore < 0.1 && (local.x !== 0 || local.y !== 0),
        tags: [],
      })
    }
  }

  tagCandidates(candidates)
  const sorted = [...candidates].sort((a, b) => a.score - b.score)
  const tagged = sorted.filter((c) => c.tags.length > 0)
  const untagged = sorted.filter((c) => c.tags.length === 0)
  return [...tagged, ...untagged].slice(0, maxCandidates)
}
