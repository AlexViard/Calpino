import { Badge, Box, Card, Field, Flex, IconButton, Input, NativeSelect, SimpleGrid } from '@chakra-ui/react'
import { ColorSwatchPicker } from '@/components/form/ColorSwatchPicker'
import { NumberField } from '@/components/form/NumberField'
import { defaultColorForType } from '@/lib/materialSwatches'
import { cmToMm, mmToCm } from '@/lib/units'
import type { MaterialType, PatternType, Point, Surface, SurfaceType } from '@/types/project'

function wallLength(contour: Point[], i: number): number {
  const a = contour[i % contour.length]
  const b = contour[(i + 1) % contour.length]
  return Math.hypot(b.x - a.x, b.y - a.y)
}

const typeLabel: Record<SurfaceType, string> = {
  floor: 'Sol',
  wall: 'Mur',
  credence: 'Crédence',
}

function TrashIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2m3 0-1 13a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 7h14Z" />
    </svg>
  )
}

interface SurfaceCardProps {
  surface: Surface
  contour: Point[]
  openSegments?: number[]
  highlighted?: boolean
  cardRef?: (el: HTMLDivElement | null) => void
  onChange: (patch: Partial<Omit<Surface, 'id' | 'roomId' | 'type'>>) => void
  onRemove: () => void
}

export function SurfaceCard({ surface, contour, openSegments = [], highlighted = false, cardRef, onChange, onRemove }: SurfaceCardProps) {
  const { material, pattern } = surface

  return (
    <Card.Root
      ref={cardRef}
      bg="bg.surface"
      borderWidth="1px"
      borderColor={highlighted ? 'accent.default' : 'border.default'}
      boxShadow={highlighted ? 'sm' : undefined}
      transition="border-color 0.2s"
    >
      <Card.Body>
        <Flex justify="space-between" align="center" mb={4} gap={3}>
          <Flex align="center" gap={2} flex="1">
            <Badge bg="accent.subtle" color="accent.emphasized">
              {typeLabel[surface.type]}
            </Badge>
            <Input
              value={surface.name}
              onChange={(e) => onChange({ name: e.target.value })}
              variant="flushed"
              fontWeight="600"
              maxW="14rem"
            />
          </Flex>
          <IconButton aria-label="Supprimer la surface" variant="ghost" size="sm" color="fg.muted" onClick={onRemove}>
            <TrashIcon />
          </IconButton>
        </Flex>

        {(surface.type === 'wall' || surface.type === 'credence') && (
          <SimpleGrid columns={{ base: 2, md: 3 }} gap={3} mb={4}>
            <Field.Root>
              <Field.Label>Mur</Field.Label>
              <NativeSelect.Root>
                <NativeSelect.Field value={surface.segmentIndex ?? 0} onChange={(e) => onChange({ segmentIndex: Number(e.target.value) })}>
                  {contour
                    .map((_, i) => i)
                    .filter((i) => !openSegments.includes(i))
                    .map((i) => (
                      <option key={i} value={i}>
                        Mur {i + 1} ({mmToCm(wallLength(contour, i)).toFixed(0)} cm)
                      </option>
                    ))}
                </NativeSelect.Field>
                <NativeSelect.Indicator />
              </NativeSelect.Root>
            </Field.Root>
            <NumberField
              label="Hauteur départ (cm)"
              value={mmToCm(surface.heightRange?.from ?? 0)}
              onChange={(v) => onChange({ heightRange: { from: cmToMm(v), to: surface.heightRange?.to ?? cmToMm(v) } })}
              min={0}
              step={5}
            />
            <NumberField
              label="Hauteur fin (cm)"
              value={mmToCm(surface.heightRange?.to ?? 0)}
              onChange={(v) => onChange({ heightRange: { from: surface.heightRange?.from ?? 0, to: cmToMm(v) } })}
              min={0}
              step={5}
            />
          </SimpleGrid>
        )}

        <SimpleGrid columns={{ base: 2, md: 4 }} gap={3} mb={4}>
          {surface.type === 'floor' && (
            <Field.Root>
              <Field.Label>Matériau</Field.Label>
              <NativeSelect.Root>
                <NativeSelect.Field
                  value={material.type}
                  onChange={(e) => {
                    const type = e.target.value as MaterialType
                    onChange({ material: { ...material, type, color: defaultColorForType(type) } })
                  }}
                >
                  <option value="tile">Carrelage</option>
                  <option value="flooring">Parquet / stratifié</option>
                </NativeSelect.Field>
                <NativeSelect.Indicator />
              </NativeSelect.Root>
            </Field.Root>
          )}
          <NumberField
            label="Largeur unité (cm)"
            value={mmToCm(material.unitWidth)}
            onChange={(v) => onChange({ material: { ...material, unitWidth: cmToMm(v) } })}
            min={1}
            step={1}
          />
          <NumberField
            label="Longueur unité (cm)"
            value={mmToCm(material.unitLength)}
            onChange={(v) => onChange({ material: { ...material, unitLength: cmToMm(v) } })}
            min={1}
            step={1}
          />
          {material.type === 'tile' ? (
            <NumberField
              label="Joint (mm)"
              value={material.groutWidth}
              onChange={(v) => onChange({ material: { ...material, groutWidth: v } })}
              min={0}
              max={20}
            />
          ) : (
            <NumberField
              label="Jeu dilatation (mm)"
              value={material.expansionGap}
              onChange={(v) => onChange({ material: { ...material, expansionGap: v } })}
              min={0}
              max={30}
            />
          )}
          <NumberField
            label="Marge de chute (%)"
            value={material.wasteMarginPct}
            onChange={(v) => onChange({ material: { ...material, wasteMarginPct: v } })}
            min={0}
            max={50}
          />
          <NumberField
            label="Unités par boîte"
            value={material.unitsPerBox ?? 0}
            onChange={(v) => onChange({ material: { ...material, unitsPerBox: v > 0 ? v : undefined } })}
            min={0}
            max={200}
            helperText="0 = inconnu, quantité en unités seulement"
          />
        </SimpleGrid>

        <Box mb={4}>
          <ColorSwatchPicker
            materialType={material.type}
            value={material.color}
            onChange={(color) => onChange({ material: { ...material, color } })}
          />
        </Box>

        <SimpleGrid columns={{ base: 2, md: 4 }} gap={3}>
          <Field.Root>
            <Field.Label>Motif de pose</Field.Label>
            <NativeSelect.Root>
              <NativeSelect.Field
                value={pattern.pattern}
                onChange={(e) => onChange({ pattern: { ...pattern, pattern: e.target.value as PatternType } })}
              >
                <option value="straight">Droit</option>
                <option value="brick">Quinconce</option>
                <option value="diagonal">Diagonal</option>
              </NativeSelect.Field>
              <NativeSelect.Indicator />
            </NativeSelect.Root>
          </Field.Root>
          {pattern.pattern === 'brick' && (
            <NumberField
              label="Décalage (%)"
              value={pattern.brickOffsetPct}
              onChange={(v) => onChange({ pattern: { ...pattern, brickOffsetPct: v } })}
              min={0}
              max={100}
              step={5}
            />
          )}
          <NumberField
            label="Découpe mini (mm)"
            value={material.minCutSize}
            onChange={(v) => onChange({ material: { ...material, minCutSize: v } })}
            min={0}
            max={200}
          />
        </SimpleGrid>
      </Card.Body>
    </Card.Root>
  )
}
