import { Button, Card, Field, Flex, IconButton, Input, NativeSelect, Text, VStack } from '@chakra-ui/react'
import { NumberField } from '@/components/form/NumberField'
import { boundingBox } from '@/lib/geometry'
import { cmToMm, mmToCm } from '@/lib/units'
import type { Obstacle, ObstacleMode, Point } from '@/types/project'

function TrashIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2m3 0-1 13a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 7h14Z" />
    </svg>
  )
}

function polygonToRect(polygon: Point[]) {
  const box = boundingBox(polygon)
  return { x: box.minX, y: box.minY, w: box.maxX - box.minX, h: box.maxY - box.minY }
}

function rectToPolygon(x: number, y: number, w: number, h: number): Point[] {
  return [
    { x, y },
    { x: x + w, y },
    { x: x + w, y: y + h },
    { x, y: y + h },
  ]
}

interface ObstaclesEditorProps {
  obstacles: Obstacle[]
  onAdd: (obstacle: Omit<Obstacle, 'id'>) => void
  onUpdate: (id: string, patch: Partial<Omit<Obstacle, 'id'>>) => void
  onRemove: (id: string) => void
}

export function ObstaclesEditor({ obstacles, onAdd, onUpdate, onRemove }: ObstaclesEditorProps) {
  return (
    <VStack align="stretch" gap={3}>
      {obstacles.length === 0 && (
        <Text fontSize="sm" color="fg.muted">
          Aucun obstacle pour l'instant (poteau, gaine, trappe...).
        </Text>
      )}
      {obstacles.map((obstacle) => {
        const rect = polygonToRect(obstacle.polygon)
        const setRect = (patch: Partial<typeof rect>) => {
          const merged = { ...rect, ...patch }
          onUpdate(obstacle.id, { polygon: rectToPolygon(merged.x, merged.y, merged.w, merged.h) })
        }
        return (
          <Card.Root key={obstacle.id} bg="bg.subtle" borderWidth="1px" borderColor="border.default">
            <Card.Body>
              <Flex gap={3} wrap="wrap" align="end">
                <Field.Root minW="9rem" flex="1">
                  <Field.Label>Nom</Field.Label>
                  <Input value={obstacle.label} onChange={(e) => onUpdate(obstacle.id, { label: e.target.value })} />
                </Field.Root>
                <NumberField label="Position X (cm)" value={mmToCm(rect.x)} onChange={(v) => setRect({ x: cmToMm(v) })} min={0} />
                <NumberField label="Position Y (cm)" value={mmToCm(rect.y)} onChange={(v) => setRect({ y: cmToMm(v) })} min={0} />
                <NumberField label="Largeur (cm)" value={mmToCm(rect.w)} onChange={(v) => setRect({ w: cmToMm(v) })} min={1} />
                <NumberField label="Profondeur (cm)" value={mmToCm(rect.h)} onChange={(v) => setRect({ h: cmToMm(v) })} min={1} />
                <Field.Root minW="12rem" flex="1">
                  <Field.Label>Traitement</Field.Label>
                  <NativeSelect.Root>
                    <NativeSelect.Field
                      value={obstacle.mode}
                      onChange={(e) => onUpdate(obstacle.id, { mode: e.target.value as ObstacleMode })}
                    >
                      <option value="exclude">Zone exclue</option>
                      <option value="countedIfRemovable">Carrelé dessous (démontable)</option>
                    </NativeSelect.Field>
                    <NativeSelect.Indicator />
                  </NativeSelect.Root>
                </Field.Root>
                <IconButton aria-label="Supprimer cet obstacle" variant="ghost" size="sm" color="fg.muted" onClick={() => onRemove(obstacle.id)}>
                  <TrashIcon />
                </IconButton>
              </Flex>
            </Card.Body>
          </Card.Root>
        )
      })}
      <Button
        size="sm"
        variant="outline"
        alignSelf="start"
        onClick={() => onAdd({ label: 'Obstacle', mode: 'exclude', polygon: rectToPolygon(500, 500, 300, 300) })}
      >
        + Obstacle
      </Button>
    </VStack>
  )
}
