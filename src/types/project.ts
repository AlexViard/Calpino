import { rectangleContour } from '@/lib/geometry'
import { defaultColorForType } from '@/lib/materialSwatches'

/** Toutes les longueurs sont en mm. */
export interface Point {
  x: number
  y: number
}

export type DoorBehavior = 'threshold' | 'continuous'

export interface Opening {
  id: string
  /** Index du segment du contour (mur) sur lequel se trouve l'ouverture. */
  segmentIndex: number
  /** Distance depuis le sommet de départ du segment. */
  offsetFromStart: number
  width: number
  behavior: DoorBehavior
}

export type ObstacleMode = 'exclude' | 'countedIfRemovable'

export interface Obstacle {
  id: string
  label: string
  /** Coordonnées relatives au contour de la pièce. */
  polygon: Point[]
  mode: ObstacleMode
}

export interface Room {
  id: string
  name: string
  contour: Point[]
  ceilingHeight: number
  openings: Opening[]
  obstacles: Obstacle[]
  referenceSegmentIndex?: number
  /** Index des arêtes du contour sans mur physique (ex. le 4e côté ouvert d'une douche).
   * Le sol reste calculé sur le contour complet ; seuls le rendu des murs et le choix
   * d'une surface murale en tiennent compte. */
  openSegments: number[]
}

export type SurfaceType = 'floor' | 'wall' | 'credence'
export type MaterialType = 'tile' | 'flooring'
export type PatternType = 'straight' | 'brick' | 'diagonal'

export interface MaterialSpec {
  type: MaterialType
  unitWidth: number
  unitLength: number
  /** mm, carrelage uniquement. */
  groutWidth: number
  /** mm, parquet/stratifié uniquement (jeu de dilatation en périphérie). */
  expansionGap: number
  wasteMarginPct: number
  minCutSize: number
  /** Carreaux/lames par boîte, tel qu'indiqué sur l'emballage — optionnel, pour convertir la commande en nombre de boîtes. */
  unitsPerBox?: number
  /** Couleur du matériau (hex) — purement visuel, pour les aperçus 2D/3D. */
  color: string
}

export interface PatternSpec {
  pattern: PatternType
  /** % de décalage entre rangées, motif quinconce uniquement. */
  brickOffsetPct: number
  orientationDeg: number
  /** null = laissé au moteur / à l'IA. */
  startPoint: Point | null
}

export interface Surface {
  id: string
  roomId: string
  type: SurfaceType
  name: string
  /** Mur concerné, pour type 'wall' | 'credence'. */
  segmentIndex?: number
  /** Bande de pose en hauteur (mm depuis le sol), pour type 'wall' | 'credence'. */
  heightRange?: { from: number; to: number }
  material: MaterialSpec
  pattern: PatternSpec
  /** Gabarits de découpe cochés comme faits pendant la pose (clé "largeurxlongueur", mm) — suivi de chantier, purement pratique. */
  completedCuts?: string[]
}

export interface Project {
  id: string
  name: string
  room: Room
  surfaces: Surface[]
  createdAt: string
  updatedAt: string
}

function newId(): string {
  return crypto.randomUUID()
}

export function createDefaultRoom(): Room {
  return {
    id: newId(),
    name: 'Pièce',
    contour: rectangleContour(4000, 3000),
    ceilingHeight: 2500,
    openings: [],
    obstacles: [],
    openSegments: [],
  }
}

const defaultMaterialBySurfaceType: Record<SurfaceType, MaterialSpec> = {
  floor: {
    type: 'tile',
    unitWidth: 600,
    unitLength: 600,
    groutWidth: 3,
    expansionGap: 0,
    wasteMarginPct: 10,
    minCutSize: 50,
    color: defaultColorForType('tile'),
  },
  wall: {
    type: 'tile',
    unitWidth: 300,
    unitLength: 600,
    groutWidth: 2,
    expansionGap: 0,
    wasteMarginPct: 10,
    minCutSize: 30,
    color: defaultColorForType('tile'),
  },
  credence: {
    type: 'tile',
    unitWidth: 100,
    unitLength: 100,
    groutWidth: 2,
    expansionGap: 0,
    wasteMarginPct: 15,
    minCutSize: 20,
    color: defaultColorForType('tile'),
  },
}

const defaultNameBySurfaceType: Record<SurfaceType, string> = {
  floor: 'Sol',
  wall: 'Mur',
  credence: 'Crédence',
}

export function createDefaultSurface(type: SurfaceType, room: Room): Surface {
  const surface: Surface = {
    id: newId(),
    roomId: room.id,
    type,
    name: defaultNameBySurfaceType[type],
    material: { ...defaultMaterialBySurfaceType[type] },
    pattern: {
      pattern: 'straight',
      brickOffsetPct: 50,
      orientationDeg: 0,
      startPoint: null,
    },
  }
  const firstWalledSegment = room.contour.findIndex((_, i) => !(room.openSegments ?? []).includes(i))
  const defaultSegmentIndex = firstWalledSegment >= 0 ? firstWalledSegment : 0

  if (type === 'wall') {
    surface.segmentIndex = defaultSegmentIndex
    surface.heightRange = { from: 0, to: room.ceilingHeight }
  }
  if (type === 'credence') {
    surface.segmentIndex = defaultSegmentIndex
    surface.heightRange = { from: 900, to: 1500 }
  }
  return surface
}

export function createDefaultProject(name: string): Project {
  const room = createDefaultRoom()
  const now = new Date().toISOString()
  return {
    id: newId(),
    name,
    room,
    surfaces: [createDefaultSurface('floor', room)],
    createdAt: now,
    updatedAt: now,
  }
}

export function isProject(data: unknown): data is Project {
  if (!data || typeof data !== 'object') return false
  const d = data as Record<string, unknown>
  if (typeof d.id !== 'string' || typeof d.name !== 'string') return false
  const room = d.room as Record<string, unknown> | undefined
  if (!room || !Array.isArray(room.contour)) return false
  if (!Array.isArray(d.surfaces)) return false
  return true
}
