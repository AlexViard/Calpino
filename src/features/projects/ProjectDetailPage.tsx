import { Badge, Box, Button, Card, Container, Flex, Heading, IconButton, Input, SimpleGrid, Spinner, Text, VStack } from '@chakra-ui/react'
import { lazy, Suspense, useMemo, useRef, useState } from 'react'
import { ConfirmDialog } from '@/components/form/ConfirmDialog'
import { NumberField } from '@/components/form/NumberField'
import type { LayoutResult } from '@/engine/layout'
import { computeSurfaceLayout } from '@/engine/surfaceLayout'
import { OpeningsEditor } from '@/features/rooms/OpeningsEditor'
import { RoomShapeEditor } from '@/features/rooms/RoomShapeEditor'
import { RoomSvg } from '@/features/rooms/RoomSvg'
import { ObstaclesEditor } from '@/features/rooms/ObstaclesEditor'
import type { Scene3DSelection } from '@/features/scene3d/RoomScene'
import { Scene3DErrorBoundary } from '@/features/scene3d/Scene3DErrorBoundary'
import { cmToMm, formatM2, mmToCm } from '@/lib/units'
import { useProjectStore } from '@/store/projectStore'
import { toaster } from '@/theme/toaster'
import { SurfaceCard } from './SurfaceCard'
import { SurfaceResultsCard } from './SurfaceResultsCard'

// three.js + react-three-fiber are heavy — only fetched once a project is actually opened.
const RoomScene = lazy(() => import('@/features/scene3d/RoomScene').then((m) => ({ default: m.RoomScene })))

function ArrowLeftIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 12H5m0 0 6 6m-6-6 6-6" />
    </svg>
  )
}

export function ProjectDetailPage({ onBack }: { onBack: () => void }) {
  const {
    activeProject,
    renameActiveProject,
    updateRoom,
    setRoomContour,
    toggleOpenSegment,
    addOpening,
    updateOpening,
    removeOpening,
    addObstacle,
    updateObstacle,
    removeObstacle,
    addSurface,
    updateSurface,
    removeSurface,
    toggleCutCompleted,
    exportProject,
    deleteProject,
  } = useProjectStore()
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [selection, setSelection] = useState<Scene3DSelection>(null)
  const cardRefs = useRef(new Map<string, HTMLDivElement>())

  const floorSurface = activeProject?.surfaces.find((s) => s.type === 'floor')

  const selectedSurfaceId = !activeProject
    ? null
    : selection?.type === 'floor'
      ? (floorSurface?.id ?? null)
      : selection?.type === 'wall'
        ? (activeProject.surfaces.find((s) => s.segmentIndex === selection.segmentIndex)?.id ?? null)
        : null

  const handleSelectionChange = (next: Scene3DSelection) => {
    setSelection(next)
    const targetId =
      next?.type === 'floor'
        ? floorSurface?.id
        : next?.type === 'wall'
          ? activeProject?.surfaces.find((s) => s.segmentIndex === next.segmentIndex)?.id
          : undefined
    if (targetId) cardRefs.current.get(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  const layoutsBySurface = useMemo(() => {
    const map = new Map<string, LayoutResult | null>()
    if (!activeProject) return map
    for (const surface of activeProject.surfaces) {
      try {
        map.set(surface.id, computeSurfaceLayout(surface, activeProject.room))
      } catch {
        map.set(surface.id, null)
      }
    }
    return map
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeProject?.room, activeProject?.surfaces])

  const floorLayout = floorSurface ? (layoutsBySurface.get(floorSurface.id) ?? null) : null

  if (!activeProject) return null
  const { room } = activeProject

  return (
    <Container maxW="4xl" py={{ base: 8, md: 12 }}>
      <VStack align="stretch" gap={6}>
        <Flex justify="space-between" align="center" wrap="wrap" gap={3}>
          <Flex align="center" gap={3} flex="1" minW="16rem">
            <IconButton aria-label="Retour aux projets" variant="ghost" onClick={onBack}>
              <ArrowLeftIcon />
            </IconButton>
            <Input
              value={activeProject.name}
              onChange={(e) => renameActiveProject(e.target.value)}
              variant="flushed"
              fontSize="xl"
              fontWeight="700"
              fontFamily="heading"
              maxW="24rem"
            />
          </Flex>
          <Flex gap={2}>
            <Button
              variant="outline"
              onClick={() => {
                void exportProject(activeProject.id)
                toaster.create({ type: 'success', title: 'Export lancé', description: `${activeProject.name}.calpino.json` })
              }}
            >
              Exporter en JSON
            </Button>
            <Button variant="outline" color="red.500" borderColor="red.200" onClick={() => setDeleteOpen(true)}>
              Supprimer
            </Button>
          </Flex>
        </Flex>

        <Card.Root bg="bg.surface" borderWidth="1px" borderColor="border.default">
          <Card.Body>
            <Heading size="md" mb={4} color="fg.default">
              Pièce
            </Heading>
            <SimpleGrid columns={{ base: 2, md: 3 }} gap={3} mb={4}>
              <Box gridColumn={{ base: 'span 2', md: 'span 1' }}>
                <Text fontSize="sm" fontWeight="500" color="fg.default" mb={1}>
                  Nom
                </Text>
                <Input value={room.name} onChange={(e) => updateRoom({ name: e.target.value })} />
              </Box>
              <NumberField
                label="Hauteur sous plafond (cm)"
                value={mmToCm(room.ceilingHeight)}
                onChange={(v) => updateRoom({ ceilingHeight: cmToMm(v) })}
                min={100}
              />
            </SimpleGrid>

            <RoomShapeEditor
              contour={room.contour}
              openSegments={room.openSegments ?? []}
              onChange={setRoomContour}
              onToggleOpenSegment={toggleOpenSegment}
            />

            <Heading size="sm" mt={6} mb={2} color="fg.default">
              Portes
            </Heading>
            <OpeningsEditor
              contour={room.contour}
              openings={room.openings}
              openSegments={room.openSegments ?? []}
              onAdd={addOpening}
              onUpdate={updateOpening}
              onRemove={removeOpening}
            />

            <Heading size="sm" mt={6} mb={2} color="fg.default">
              Obstacles
            </Heading>
            <ObstaclesEditor obstacles={room.obstacles} onAdd={addObstacle} onUpdate={updateObstacle} onRemove={removeObstacle} />
          </Card.Body>
        </Card.Root>

        {floorSurface && floorLayout && (
          <Card.Root bg="bg.surface" borderWidth="1px" borderColor="border.default">
            <Card.Body>
              <Flex justify="space-between" align="center" mb={3} wrap="wrap" gap={2}>
                <Heading size="md" color="fg.default">
                  Aperçu du sol
                </Heading>
                <Flex gap={2} wrap="wrap">
                  <Badge bg="accent.subtle" color="accent.emphasized">
                    {floorLayout.fullCount} entiers
                  </Badge>
                  <Badge bg="bg.subtle" color="fg.muted">
                    {floorLayout.cutGroups.reduce((n, g) => n + g.count, 0)} découpes
                  </Badge>
                  <Badge bg="bg.subtle" color="fg.muted">
                    ≈ {formatM2(floorLayout.usableAreaMm2)}
                  </Badge>
                  {floorLayout.minCutViolationCount > 0 && (
                    <Badge bg="red.100" color="red.700">
                      {floorLayout.minCutViolationCount} découpe(s) sous le seuil mini
                    </Badge>
                  )}
                </Flex>
              </Flex>
              <Box borderWidth="1px" borderColor="border.default" borderRadius="md" overflow="hidden" bg="bg.subtle">
                <RoomSvg
                  contour={room.contour}
                  openings={room.openings}
                  obstacles={room.obstacles}
                  openSegments={room.openSegments ?? []}
                  layout={floorLayout}
                  materialColor={floorSurface?.material.color}
                />
              </Box>
            </Card.Body>
          </Card.Root>
        )}

        <Card.Root bg="bg.surface" borderWidth="1px" borderColor="border.default">
          <Card.Body>
            <Heading size="md" mb={3} color="fg.default">
              Vue 3D
            </Heading>
            <Box
              h="24rem"
              borderWidth="1px"
              borderColor="border.default"
              borderRadius="md"
              overflow="hidden"
              bg="bg.subtle"
            >
              <Scene3DErrorBoundary>
                <Suspense
                  fallback={
                    <Flex h="full" align="center" justify="center">
                      <Spinner color="accent.default" />
                    </Flex>
                  }
                >
                  <RoomScene
                    room={room}
                    floorLayout={floorLayout}
                    floorColor={floorSurface?.material.color}
                    wallSurfaces={activeProject.surfaces.filter((s) => s.type !== 'floor')}
                    selection={selection}
                    onSelectionChange={handleSelectionChange}
                  />
                </Suspense>
              </Scene3DErrorBoundary>
            </Box>
            <Text fontSize="xs" color="fg.muted" mt={2}>
              Clic-glisser pour tourner, molette pour zoomer. Clique un mur ou le sol pour ouvrir sa fiche
              ci-dessous.
            </Text>
          </Card.Body>
        </Card.Root>

        <Flex justify="space-between" align="center">
          <Heading size="md" color="fg.default">
            Surfaces à carreler
          </Heading>
          <Flex gap={2}>
            <Button size="sm" variant="outline" onClick={() => addSurface('wall')}>
              + Mur
            </Button>
            <Button size="sm" variant="outline" onClick={() => addSurface('credence')}>
              + Crédence
            </Button>
          </Flex>
        </Flex>

        <VStack align="stretch" gap={4}>
          {activeProject.surfaces.map((surface) => (
            <SurfaceCard
              key={surface.id}
              surface={surface}
              contour={room.contour}
              openSegments={room.openSegments ?? []}
              highlighted={selectedSurfaceId === surface.id}
              cardRef={(el) => {
                if (el) cardRefs.current.set(surface.id, el)
                else cardRefs.current.delete(surface.id)
              }}
              onChange={(patch) => updateSurface(surface.id, patch)}
              onRemove={() => removeSurface(surface.id)}
            />
          ))}
        </VStack>

        <Heading size="md" color="fg.default">
          Récapitulatif de commande
        </Heading>

        <Card.Root bg="bg.surface" borderWidth="1px" borderColor="border.default">
          <Card.Body>
            <Text fontSize="sm" color="fg.muted" mb={3}>
              Ce qu'il faut commander pour chaque surface — le détail (pourquoi ce chiffre, quelles découpes) est
              juste en dessous.
            </Text>
            <VStack align="stretch" gap={0}>
              {activeProject.surfaces.map((surface, i) => {
                const layout = layoutsBySurface.get(surface.id)
                if (!layout) return null
                const unitAreaMm2 = surface.material.unitWidth * surface.material.unitLength
                const boxCount = surface.material.unitsPerBox ? Math.ceil(layout.tilesToBuy / surface.material.unitsPerBox) : null
                return (
                  <Flex
                    key={surface.id}
                    justify="space-between"
                    align="center"
                    py={2}
                    borderTopWidth={i === 0 ? undefined : '1px'}
                    borderColor="border.default"
                    wrap="wrap"
                    gap={2}
                  >
                    <Text color="fg.default">
                      {surface.name}{' '}
                      <Text as="span" color="fg.muted" fontSize="sm">
                        ({surface.material.type === 'tile' ? 'carrelage' : 'parquet/stratifié'}{' '}
                        {mmToCm(surface.material.unitWidth)}×{mmToCm(surface.material.unitLength)} cm)
                      </Text>
                    </Text>
                    <Text fontWeight="700" color="accent.emphasized">
                      {layout.tilesToBuy} unité{layout.tilesToBuy > 1 ? 's' : ''}
                      {boxCount ? ` — ${boxCount} boîte${boxCount > 1 ? 's' : ''}` : ''} (≈{' '}
                      {formatM2(layout.tilesToBuy * unitAreaMm2)})
                    </Text>
                  </Flex>
                )
              })}
            </VStack>
          </Card.Body>
        </Card.Root>

        <VStack align="stretch" gap={4}>
          {activeProject.surfaces.map((surface) => (
            <SurfaceResultsCard
              key={surface.id}
              surface={surface}
              layout={layoutsBySurface.get(surface.id) ?? null}
              projectName={activeProject.name}
              room={room}
              onApplyPattern={(patch) => updateSurface(surface.id, { pattern: { ...surface.pattern, ...patch } })}
              onToggleCut={(cutKey) => toggleCutCompleted(surface.id, cutKey)}
            />
          ))}
        </VStack>
      </VStack>

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Supprimer ce projet ?"
        description="Cette action est définitive."
        confirmLabel="Supprimer"
        onConfirm={() => {
          void deleteProject(activeProject.id)
          onBack()
        }}
      />
    </Container>
  )
}
