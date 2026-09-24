import { Button, Card, Field, Flex, IconButton, NativeSelect, Text, VStack } from '@chakra-ui/react'
import { NumberField } from '@/components/form/NumberField'
import { cmToMm, mmToCm } from '@/lib/units'
import type { DoorBehavior, Opening, Point } from '@/types/project'

function TrashIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2m3 0-1 13a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 7h14Z" />
    </svg>
  )
}

function wallLength(contour: Point[], i: number): number {
  const a = contour[i % contour.length]
  const b = contour[(i + 1) % contour.length]
  return Math.hypot(b.x - a.x, b.y - a.y)
}

interface OpeningsEditorProps {
  contour: Point[]
  openings: Opening[]
  openSegments?: number[]
  onAdd: (opening: Omit<Opening, 'id'>) => void
  onUpdate: (id: string, patch: Partial<Omit<Opening, 'id'>>) => void
  onRemove: (id: string) => void
}

export function OpeningsEditor({ contour, openings, openSegments = [], onAdd, onUpdate, onRemove }: OpeningsEditorProps) {
  const wallIndices = contour.map((_, i) => i).filter((i) => !openSegments.includes(i))

  return (
    <VStack align="stretch" gap={3}>
      {openings.length === 0 && (
        <Text fontSize="sm" color="fg.muted">
          Aucune porte pour l'instant.
        </Text>
      )}
      {openings.map((opening) => (
        <Card.Root key={opening.id} bg="bg.subtle" borderWidth="1px" borderColor="border.default">
          <Card.Body>
            <Flex gap={3} wrap="wrap" align="end">
              <Field.Root minW="9rem" flex="1">
                <Field.Label>Mur</Field.Label>
                <NativeSelect.Root>
                  <NativeSelect.Field
                    value={opening.segmentIndex}
                    onChange={(e) => onUpdate(opening.id, { segmentIndex: Number(e.target.value) })}
                  >
                    {wallIndices.map((i) => (
                      <option key={i} value={i}>
                        Mur {i + 1} ({mmToCm(wallLength(contour, i)).toFixed(0)} cm)
                      </option>
                    ))}
                  </NativeSelect.Field>
                  <NativeSelect.Indicator />
                </NativeSelect.Root>
              </Field.Root>
              <NumberField
                label="Départ depuis le coin (cm)"
                value={mmToCm(opening.offsetFromStart)}
                onChange={(v) => onUpdate(opening.id, { offsetFromStart: cmToMm(v) })}
                min={0}
              />
              <NumberField
                label="Largeur (cm)"
                value={mmToCm(opening.width)}
                onChange={(v) => onUpdate(opening.id, { width: cmToMm(v) })}
                min={10}
              />
              <Field.Root minW="10rem" flex="1">
                <Field.Label>Raccord</Field.Label>
                <NativeSelect.Root>
                  <NativeSelect.Field
                    value={opening.behavior}
                    onChange={(e) => onUpdate(opening.id, { behavior: e.target.value as DoorBehavior })}
                  >
                    <option value="threshold">Seuil marqué</option>
                    <option value="continuous">Raccord continu</option>
                  </NativeSelect.Field>
                  <NativeSelect.Indicator />
                </NativeSelect.Root>
              </Field.Root>
              <IconButton aria-label="Supprimer cette porte" variant="ghost" size="sm" color="fg.muted" onClick={() => onRemove(opening.id)}>
                <TrashIcon />
              </IconButton>
            </Flex>
          </Card.Body>
        </Card.Root>
      ))}
      <Button
        size="sm"
        variant="outline"
        alignSelf="start"
        disabled={wallIndices.length === 0}
        onClick={() => onAdd({ segmentIndex: wallIndices[0] ?? 0, offsetFromStart: 0, width: 900, behavior: 'threshold' })}
      >
        + Porte
      </Button>
    </VStack>
  )
}
