import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { useMemo } from 'react'
import { boundingBox } from '@/lib/geometry'
import type { LayoutResult } from '@/engine/layout'
import type { Room, Surface } from '@/types/project'
import { contourCentroid, mmToM } from './geometry3d'
import { FloorMesh, WallMeshes } from './RoomModel'

export type Scene3DSelection = { type: 'floor' } | { type: 'wall'; segmentIndex: number } | null

interface RoomSceneProps {
  room: Room
  floorLayout: LayoutResult | null
  floorColor?: string
  wallSurfaces?: Surface[]
  selection?: Scene3DSelection
  onSelectionChange?: (selection: Scene3DSelection) => void
}

export function RoomScene({ room, floorLayout, floorColor, wallSurfaces = [], selection = null, onSelectionChange }: RoomSceneProps) {
  const { contour, ceilingHeight } = room
  const center = useMemo(() => contourCentroid(contour), [contour])
  const span = useMemo(() => {
    const box = boundingBox(contour)
    return mmToM(Math.max(box.maxX - box.minX, box.maxY - box.minY, 2000))
  }, [contour])
  const ceilingM = mmToM(ceilingHeight)

  return (
    <Canvas
      shadows
      camera={{ position: [center.x + span * 0.9, span * 0.85, center.z + span * 0.9], fov: 45 }}
      style={{ width: '100%', height: '100%' }}
      onPointerMissed={() => onSelectionChange?.(null)}
    >
      <ambientLight intensity={0.7} />
      <directionalLight position={[center.x + span, span * 2, center.z + span]} intensity={1.1} castShadow />
      <FloorMesh
        contour={contour}
        layout={floorLayout}
        materialColor={floorColor}
        selected={selection?.type === 'floor'}
        onSelect={onSelectionChange ? () => onSelectionChange({ type: 'floor' }) : undefined}
      />
      <WallMeshes
        room={room}
        surfaces={wallSurfaces}
        selectedSegmentIndex={selection?.type === 'wall' ? selection.segmentIndex : null}
        onSelectWall={onSelectionChange ? (segmentIndex) => onSelectionChange({ type: 'wall', segmentIndex }) : undefined}
      />
      <OrbitControls target={[center.x, ceilingM / 2, center.z]} maxPolarAngle={Math.PI / 2 - 0.02} minDistance={span * 0.3} maxDistance={span * 4} />
    </Canvas>
  )
}
