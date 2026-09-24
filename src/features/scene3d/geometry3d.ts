import * as THREE from 'three'
import type { Point } from '@/types/project'

/** Three.js travaille naturellement en unités "humaines" (~1-10) ; le modèle est en mm. */
export function mmToM(mm: number): number {
  return mm / 1000
}

/** (x, y) du plan 2D de la pièce -> (X, Y=0, Z) dans la scène 3D, Y-up. */
export function toWorld(p: Point): THREE.Vector3 {
  return new THREE.Vector3(mmToM(p.x), 0, mmToM(p.y))
}

export function contourCentroid(contour: Point[]): THREE.Vector3 {
  const sum = contour.reduce<THREE.Vector3>((acc, p) => acc.add(toWorld(p)), new THREE.Vector3())
  return sum.divideScalar(contour.length)
}

/**
 * Base orthonormée d'un mur : axe le long du mur (dir), vertical (up), normale horizontale.
 * Utilisée pour orienter un panneau de mur construit dans son repère local (u=le long du mur, v=hauteur).
 */
export interface WallHole {
  start: number
  end: number
  height: number
}

/** Rectangle mur (0,0)-(length,height) avec des trous rectangulaires pour les portes. */
export function buildWallShape(length: number, height: number, holes: WallHole[]): THREE.Shape {
  const shape = new THREE.Shape()
  shape.moveTo(0, 0)
  shape.lineTo(length, 0)
  shape.lineTo(length, height)
  shape.lineTo(0, height)
  shape.lineTo(0, 0)
  for (const hole of holes) {
    const path = new THREE.Path()
    path.moveTo(hole.start, 0)
    path.lineTo(hole.end, 0)
    path.lineTo(hole.end, hole.height)
    path.lineTo(hole.start, hole.height)
    path.lineTo(hole.start, 0)
    shape.holes.push(path)
  }
  return shape
}

/** Contour 2D -> Shape pour un sol plat (le repère local est inversé en Y pour compenser
 * la rotation -90° sur X qui pose la géométrie à plat : local (x,-y) -> monde (x,0,y). */
export function contourToFloorShape(points: Point[]): THREE.Shape {
  const shape = new THREE.Shape()
  points.forEach((p, i) => {
    const x = mmToM(p.x)
    const y = -mmToM(p.y)
    if (i === 0) shape.moveTo(x, y)
    else shape.lineTo(x, y)
  })
  shape.closePath()
  return shape
}

/** Fragment de calepinage mur (repère local u=le long du mur, v=hauteur) -> Shape, décalé de heightOffsetM. */
export function wallFragmentShape(points: Point[], heightOffsetM: number): THREE.Shape {
  const shape = new THREE.Shape()
  points.forEach((p, i) => {
    const x = mmToM(p.x)
    const y = heightOffsetM + mmToM(p.y)
    if (i === 0) shape.moveTo(x, y)
    else shape.lineTo(x, y)
  })
  shape.closePath()
  return shape
}

export function wallBasis(start: Point, end: Point) {
  const startW = toWorld(start)
  const endW = toWorld(end)
  const dir = new THREE.Vector3().subVectors(endW, startW)
  const length = dir.length()
  dir.normalize()
  const up = new THREE.Vector3(0, 1, 0)
  const normal = new THREE.Vector3().crossVectors(dir, up).normalize()
  return { start: startW, end: endW, dir, up, normal, length }
}
