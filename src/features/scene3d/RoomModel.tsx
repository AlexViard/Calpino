import { useToken } from '@chakra-ui/react'
import { useMemo } from 'react'
import * as THREE from 'three'
import type { LayoutResult } from '@/engine/layout'
import { computeSurfaceLayout } from '@/engine/surfaceLayout'
import { darken } from '@/lib/color'
import type { Point, Room, Surface } from '@/types/project'
import { buildWallShape, contourToFloorShape, mmToM, wallBasis, wallFragmentShape } from './geometry3d'

const DOOR_HEIGHT_M = 2.1
const WALL_THICKNESS_M = 0.08
const TILE_OFFSET_M = WALL_THICKNESS_M / 2 + 0.003

interface FloorMeshProps {
  contour: Point[]
  layout: LayoutResult | null
  materialColor?: string
  selected?: boolean
  onSelect?: () => void
}

export function FloorMesh({ contour, layout, materialColor, selected = false, onSelect }: FloorMeshProps) {
  const [accentSubtle, fgMuted, accentEmphasized] = useToken('colors', ['accent.subtle', 'fg.muted', 'accent.emphasized'])
  const fullColor = materialColor ?? accentSubtle
  const cutColor = materialColor ? darken(materialColor, 0.22) : fgMuted

  const fragmentShapes = useMemo(() => {
    if (!layout) return null
    return layout.fragments.map((f) => ({ shape: contourToFloorShape(f.corners), kind: f.kind }))
  }, [layout])

  const plainShape = useMemo(() => (layout ? null : contourToFloorShape(contour)), [contour, layout])

  const handleClick = onSelect
    ? (e: { stopPropagation: () => void }) => {
        e.stopPropagation()
        onSelect()
      }
    : undefined

  if (fragmentShapes) {
    return (
      <group rotation-x={-Math.PI / 2} onClick={handleClick}>
        {fragmentShapes.map((f, i) => (
          <mesh key={i} receiveShadow>
            <shapeGeometry args={[f.shape]} />
            <meshStandardMaterial
              color={f.kind === 'full' ? fullColor : cutColor}
              emissive={selected ? accentEmphasized : undefined}
              emissiveIntensity={selected ? 0.35 : 0}
              side={THREE.DoubleSide}
            />
          </mesh>
        ))}
      </group>
    )
  }

  return (
    <mesh rotation-x={-Math.PI / 2} receiveShadow onClick={handleClick}>
      <shapeGeometry args={[plainShape!]} />
      <meshStandardMaterial
        color={fgMuted}
        emissive={selected ? accentEmphasized : undefined}
        emissiveIntensity={selected ? 0.35 : 0}
        side={THREE.DoubleSide}
      />
    </mesh>
  )
}

interface WallMeshesProps {
  room: Room
  /** Surfaces de type mur/crédence — calepinées sur leur propre rectangle local et plaquées sur le mur correspondant. */
  surfaces: Surface[]
  selectedSegmentIndex?: number | null
  onSelectWall?: (segmentIndex: number) => void
}

export function WallMeshes({ room, surfaces, selectedSegmentIndex = null, onSelectWall }: WallMeshesProps) {
  const { contour, ceilingHeight, openings } = room
  const [wallColor, accentSubtle, accentEmphasized] = useToken('colors', ['bg.subtle', 'accent.subtle', 'accent.emphasized'])
  const ceilingM = mmToM(ceilingHeight)

  const layoutsBySegment = useMemo(() => {
    const map = new Map<number, { layout: LayoutResult; fromM: number; color: string }>()
    for (const surface of surfaces) {
      if (surface.segmentIndex === undefined || !surface.heightRange) continue
      const layout = computeSurfaceLayout(surface, room)
      if (!layout) continue
      map.set(surface.segmentIndex, { layout, fromM: mmToM(surface.heightRange.from), color: surface.material.color })
    }
    return map
  }, [room, surfaces])

  return (
    <>
      {contour.map((start, i) => {
        const end = contour[(i + 1) % contour.length]
        const basis = wallBasis(start, end)
        const holes = openings
          .filter((o) => o.segmentIndex === i)
          .map((o) => ({
            start: mmToM(o.offsetFromStart),
            end: mmToM(o.offsetFromStart + o.width),
            height: Math.min(DOOR_HEIGHT_M, ceilingM),
          }))
        const isOpen = (room.openSegments ?? []).includes(i)
        const shape = buildWallShape(basis.length, ceilingM, holes)
        const quaternion = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(basis.dir, basis.up, basis.normal))
        const overlay = layoutsBySegment.get(i)
        const isSelected = selectedSegmentIndex === i
        const fullColor = overlay ? overlay.color : accentSubtle
        const cutColor = overlay ? darken(overlay.color, 0.22) : accentSubtle

        return (
          <group key={i} position={basis.start} quaternion={quaternion}>
            {!isOpen && (
              <mesh
                castShadow
                receiveShadow
                onClick={
                  onSelectWall
                    ? (e) => {
                        e.stopPropagation()
                        onSelectWall(i)
                      }
                    : undefined
                }
              >
                <extrudeGeometry args={[shape, { depth: WALL_THICKNESS_M, bevelEnabled: false }]} />
                <meshStandardMaterial
                  color={wallColor}
                  emissive={isSelected ? accentEmphasized : undefined}
                  emissiveIntensity={isSelected ? 0.35 : 0}
                  side={THREE.DoubleSide}
                />
              </mesh>
            )}
            {!isOpen && overlay?.layout.fragments.map((f, j) => (
              <mesh key={j} position={[0, 0, TILE_OFFSET_M]}>
                <shapeGeometry args={[wallFragmentShape(f.corners, overlay.fromM)]} />
                <meshStandardMaterial color={f.kind === 'full' ? fullColor : cutColor} side={THREE.DoubleSide} />
              </mesh>
            ))}
          </group>
        )
      })}
    </>
  )
}
