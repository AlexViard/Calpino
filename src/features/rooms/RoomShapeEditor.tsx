import { Box, Button, Checkbox, Flex, IconButton, Text, VStack } from '@chakra-ui/react'
import { useState } from 'react'
import { NumberField } from '@/components/form/NumberField'
import { polygonArea, rectangleContour, rectangleSize } from '@/lib/geometry'
import { closingEdge, contourToSegments, segmentsToContour, type WallSegmentInput } from '@/lib/segments'
import { cmToMm, formatM2, mmToCm } from '@/lib/units'
import type { Point } from '@/types/project'
import { RoomSvg } from './RoomSvg'

function isSimpleRectangle(contour: Point[]): boolean {
  if (contour.length !== 4) return false
  const { width, length } = rectangleSize(contour)
  const candidate = rectangleContour(width, length)
  return contour.every((p, i) => Math.abs(p.x - candidate[i].x) < 1 && Math.abs(p.y - candidate[i].y) < 1)
}

function TrashIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2m3 0-1 13a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 7h14Z" />
    </svg>
  )
}

interface RoomShapeEditorProps {
  contour: Point[]
  openSegments: number[]
  onChange: (contour: Point[]) => void
  onToggleOpenSegment: (index: number) => void
}

export function RoomShapeEditor({ contour, openSegments, onChange, onToggleOpenSegment }: RoomShapeEditorProps) {
  const [mode, setMode] = useState<'rectangle' | 'custom'>(isSimpleRectangle(contour) ? 'rectangle' : 'custom')
  const [segments, setSegments] = useState<WallSegmentInput[]>(() =>
    contour.length >= 3 ? contourToSegments(contour) : contourToSegments(rectangleContour(4000, 3000)),
  )
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)

  const { width, length } = rectangleSize(contour)

  const applySegments = (next: WallSegmentInput[]) => {
    setSegments(next)
    if (next.length >= 2) onChange(segmentsToContour(next))
  }

  const closing = mmToCm(closingEdge(segmentsToContour(segments)).length)

  return (
    <VStack align="stretch" gap={4}>
      <Flex gap={2}>
        <Button size="sm" variant={mode === 'rectangle' ? 'solid' : 'outline'} bg={mode === 'rectangle' ? 'accent.default' : undefined} color={mode === 'rectangle' ? 'accent.contrast' : undefined} onClick={() => setMode('rectangle')}>
          Rectangle simple
        </Button>
        <Button
          size="sm"
          variant={mode === 'custom' ? 'solid' : 'outline'}
          bg={mode === 'custom' ? 'accent.default' : undefined}
          color={mode === 'custom' ? 'accent.contrast' : undefined}
          onClick={() => {
            setSegments(contourToSegments(contour.length >= 3 ? contour : rectangleContour(width || 4000, length || 3000)))
            setMode('custom')
          }}
        >
          Forme personnalisée
        </Button>
      </Flex>

      {mode === 'rectangle' ? (
        <Flex gap={3} wrap="wrap">
          <Box flex="1" minW="10rem">
            <NumberField label="Largeur (cm)" value={mmToCm(width)} onChange={(v) => onChange(rectangleContour(cmToMm(v), length))} min={10} />
          </Box>
          <Box flex="1" minW="10rem">
            <NumberField label="Longueur (cm)" value={mmToCm(length)} onChange={(v) => onChange(rectangleContour(width, cmToMm(v)))} min={10} />
          </Box>
        </Flex>
      ) : (
        <VStack align="stretch" gap={3}>
          <Text fontSize="sm" color="fg.muted">
            Décris la pièce mur par mur en partant d'un coin : longueur, puis angle par rapport au mur précédent (90°
            = angle droit). Le dernier mur qui referme la pièce est calculé automatiquement — décoche "Mur" sur un
            côté pour le laisser ouvert (ex. le 4e côté d'une douche à 3 murs).
          </Text>
          {segments.map((segment, i) => (
            <Flex
              key={segment.id}
              gap={2}
              align="end"
              onMouseEnter={() => setHoveredIndex(i)}
              onMouseLeave={() => setHoveredIndex((current) => (current === i ? null : current))}
            >
              <Box flex="1">
                <NumberField
                  label={`Mur ${i + 1} — longueur (cm)`}
                  value={mmToCm(segment.length)}
                  onChange={(v) => applySegments(segments.map((s, j) => (j === i ? { ...s, length: cmToMm(v) } : s)))}
                  min={1}
                />
              </Box>
              <Box flex="1">
                <NumberField
                  label="Angle (°)"
                  value={segment.turnDeg}
                  onChange={(v) => applySegments(segments.map((s, j) => (j === i ? { ...s, turnDeg: v } : s)))}
                  step={45}
                  min={-180}
                  max={180}
                  helperText={i === 0 ? 'Cap de départ' : 'Par rapport au mur précédent'}
                />
              </Box>
              <Checkbox.Root
                checked={!openSegments.includes(i)}
                onCheckedChange={() => onToggleOpenSegment(i)}
                size="sm"
              >
                <Checkbox.HiddenInput />
                <Checkbox.Control>
                  <Checkbox.Indicator />
                </Checkbox.Control>
                <Checkbox.Label whiteSpace="nowrap">Mur</Checkbox.Label>
              </Checkbox.Root>
              <IconButton
                aria-label="Supprimer ce mur"
                variant="ghost"
                size="sm"
                color="fg.muted"
                disabled={segments.length <= 2}
                onClick={() => applySegments(segments.filter((_, j) => j !== i))}
              >
                <TrashIcon />
              </IconButton>
            </Flex>
          ))}
          <Flex
            gap={2}
            align="center"
            borderTopWidth="1px"
            borderColor="border.default"
            pt={3}
            onMouseEnter={() => setHoveredIndex(segments.length)}
            onMouseLeave={() => setHoveredIndex((current) => (current === segments.length ? null : current))}
          >
            <Text flex="1" fontSize="sm" color="fg.default">
              Mur {segments.length + 1} — fermeture automatique ({closing.toFixed(1)} cm)
            </Text>
            <Checkbox.Root checked={!openSegments.includes(segments.length)} onCheckedChange={() => onToggleOpenSegment(segments.length)} size="sm">
              <Checkbox.HiddenInput />
              <Checkbox.Control>
                <Checkbox.Indicator />
              </Checkbox.Control>
              <Checkbox.Label whiteSpace="nowrap">Mur</Checkbox.Label>
            </Checkbox.Root>
          </Flex>
          <Button size="sm" variant="outline" alignSelf="start" onClick={() => applySegments([...segments, { id: crypto.randomUUID(), length: 1000, turnDeg: 90 }])}>
            + Mur
          </Button>
        </VStack>
      )}

      <Box borderWidth="1px" borderColor="border.default" borderRadius="md" overflow="hidden" bg="bg.subtle">
        <RoomSvg
          contour={contour}
          openSegments={openSegments}
          editable={mode === 'custom'}
          showWallNumbers={mode === 'custom'}
          onContourChange={onChange}
          highlightSegmentIndex={hoveredIndex ?? undefined}
        />
      </Box>
      <Text fontSize="xs" color="fg.muted">
        Surface au sol : {formatM2(polygonArea(contour))} — glisse les sommets pour ajuster finement.
      </Text>
    </VStack>
  )
}
