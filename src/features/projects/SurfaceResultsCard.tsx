import { Badge, Box, Button, Card, Flex, Heading, Text, VStack } from '@chakra-ui/react'
import { useEffect, useState } from 'react'
import type { LayoutResult } from '@/engine/layout'
import { getSurfaceContour } from '@/engine/surfaceLayout'
import { CandidateComparator } from '@/features/ai/CandidateComparator'
import { InstallGuideDialog } from '@/features/projects/InstallGuideDialog'
import { PrintableSurfaceSheet } from '@/features/projects/PrintableSurfaceSheet'
import { downloadCsv, toCsv } from '@/lib/csv'
import { slugify } from '@/lib/slug'
import { formatCm, formatM2, mmToCm } from '@/lib/units'
import type { PatternSpec, Room, Surface } from '@/types/project'

function plural(count: number, singular: string, irregularPlural?: string): string {
  return count > 1 ? (irregularPlural ?? `${singular}s`) : singular
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <VStack align="start" gap={0}>
      <Text fontSize="lg" fontWeight="700" fontFamily="heading" color="fg.default">
        {value}
      </Text>
      <Text fontSize="xs" color="fg.muted">
        {label}
      </Text>
    </VStack>
  )
}

interface SurfaceResultsCardProps {
  surface: Surface
  layout: LayoutResult | null
  projectName: string
  room: Room
  onApplyPattern: (patch: Partial<PatternSpec>) => void
  onToggleCut: (cutKey: string) => void
}

export function SurfaceResultsCard({ surface, layout, projectName, room, onApplyPattern, onToggleCut }: SurfaceResultsCardProps) {
  const [comparatorOpen, setComparatorOpen] = useState(false)
  const [guideOpen, setGuideOpen] = useState(false)
  const [printing, setPrinting] = useState(false)

  useEffect(() => {
    if (!printing) return
    const id = requestAnimationFrame(() => window.print())
    const onAfterPrint = () => setPrinting(false)
    window.addEventListener('afterprint', onAfterPrint)
    return () => {
      cancelAnimationFrame(id)
      window.removeEventListener('afterprint', onAfterPrint)
    }
  }, [printing])

  if (!layout) return null

  const surfaceContour = getSurfaceContour(surface, room)

  const { material } = surface
  const totalCuts = layout.cutGroups.reduce((n, g) => n + g.count, 0)
  const consumed = layout.fullCount + totalCuts
  const unitAreaMm2 = material.unitWidth * material.unitLength
  const boxCount = material.unitsPerBox ? Math.ceil(layout.tilesToBuy / material.unitsPerBox) : null

  const exportCsv = () => {
    const headers = ['Largeur (cm)', 'Longueur (cm)', 'Quantité', 'Sous le seuil mini']
    const rows = layout.cutGroups.map((g) => [
      mmToCm(g.width).toFixed(1),
      mmToCm(g.length).toFixed(1),
      g.count,
      g.belowMinCut ? 'Oui' : 'Non',
    ])
    downloadCsv(`${slugify(projectName)}-${slugify(surface.name)}-decoupes.csv`, toCsv(headers, rows))
  }

  return (
    <Card.Root bg="bg.surface" borderWidth="1px" borderColor="border.default">
      <Card.Body>
        <Flex justify="space-between" align="center" mb={3} wrap="wrap" gap={2}>
          <Heading size="sm" color="fg.default">
            {surface.name}
          </Heading>
          <Flex gap={2} wrap="wrap">
            <Button size="xs" variant="outline" onClick={() => setComparatorOpen(true)}>
              Comparer des calepinages
            </Button>
            <Button size="xs" variant="outline" onClick={exportCsv} disabled={layout.cutGroups.length === 0}>
              Exporter les découpes (CSV)
            </Button>
            {surfaceContour && (
              <Button size="xs" variant="outline" onClick={() => setPrinting(true)}>
                Imprimer / Export PDF
              </Button>
            )}
            {surfaceContour && (
              <Button
                size="xs"
                bg="accent.default"
                color="accent.contrast"
                _hover={{ bg: 'accent.emphasized' }}
                onClick={() => setGuideOpen(true)}
              >
                Passer à la réalisation
              </Button>
            )}
          </Flex>
        </Flex>

        <Box bg="bg.subtle" borderRadius="md" p={3} mb={4}>
          <Text fontSize="sm" color="fg.default">
            <Text as="span" fontWeight="600">
              {formatM2(layout.usableAreaMm2)}
            </Text>{' '}
            à couvrir → {layout.fullCount} {plural(layout.fullCount, 'carreau', 'carreaux')} entier
            {layout.fullCount > 1 ? 's' : ''} + {totalCuts} {plural(totalCuts, 'découpe')} = {consumed}{' '}
            {plural(consumed, 'carreau', 'carreaux')} nécessaire{consumed > 1 ? 's' : ''}.
          </Text>
          <Text fontSize="sm" color="fg.default" mt={1}>
            Avec {material.wasteMarginPct}% de marge de chute :{' '}
            <Text as="span" fontWeight="700" color="accent.emphasized">
              commande {layout.tilesToBuy} {plural(layout.tilesToBuy, 'carreau', 'carreaux')}
            </Text>{' '}
            (≈ {formatM2(layout.tilesToBuy * unitAreaMm2)}).
          </Text>
          {boxCount && (
            <Text fontSize="sm" color="fg.default" mt={1}>
              Soit{' '}
              <Text as="span" fontWeight="700" color="accent.emphasized">
                {boxCount} {plural(boxCount, 'boîte')}
              </Text>{' '}
              de {material.unitsPerBox} ({boxCount * (material.unitsPerBox ?? 0)}{' '}
              {plural(boxCount * (material.unitsPerBox ?? 0), 'carreau', 'carreaux')} au total, dont{' '}
              {boxCount * (material.unitsPerBox ?? 0) - layout.tilesToBuy} en rab).
            </Text>
          )}
        </Box>

        <Flex gap={6} wrap="wrap" mb={layout.cutGroups.length > 0 ? 4 : 0}>
          <Stat label="Entiers" value={String(layout.fullCount)} />
          <Stat label="Découpes" value={String(totalCuts)} />
          <Stat label="Surface nette" value={formatM2(layout.usableAreaMm2)} />
          <Stat label="À commander" value={`${layout.tilesToBuy} unités`} />
        </Flex>

        {layout.minCutViolationCount > 0 && (
          <Badge bg="red.100" color="red.700" mb={3}>
            {layout.minCutViolationCount} découpe(s) sous le seuil mini — vérifie le calepinage avant de commander
          </Badge>
        )}

        {layout.cutGroups.length > 0 && (
          <VStack align="stretch" gap={1}>
            <Text fontSize="xs" color="fg.muted" fontWeight="600" textTransform="uppercase" letterSpacing="wide">
              Découpes à prévoir
            </Text>
            {[...layout.cutGroups]
              .sort((a, b) => b.width * b.length - a.width * a.length)
              .map((g, i) => (
                <Flex
                  key={i}
                  justify="space-between"
                  align="center"
                  gap={2}
                  fontSize="sm"
                  py={1}
                  borderTopWidth={i === 0 ? '1px' : undefined}
                  borderColor="border.default"
                >
                  <Text color="fg.muted" fontSize="xs" fontWeight="700" minW="1.2rem">
                    {i + 1}.
                  </Text>
                  <Text color="fg.default" flex="1">
                    {formatCm(g.width)} × {formatCm(g.length)}
                    {g.belowMinCut && (
                      <Text as="span" color="red.500" ml={2}>
                        (fine)
                      </Text>
                    )}
                  </Text>
                  <Text color="fg.muted">× {g.count}</Text>
                </Flex>
              ))}
          </VStack>
        )}
      </Card.Body>

      {comparatorOpen && (
        <CandidateComparator onOpenChange={setComparatorOpen} surface={surface} room={room} onApply={onApplyPattern} />
      )}
      {guideOpen && surfaceContour && (
        <InstallGuideDialog
          onOpenChange={setGuideOpen}
          surface={surface}
          contour={surfaceContour}
          layout={layout}
          completedCuts={surface.completedCuts ?? []}
          onToggleCut={onToggleCut}
        />
      )}
      {printing && surfaceContour && (
        <PrintableSurfaceSheet projectName={projectName} surface={surface} contour={surfaceContour} layout={layout} />
      )}
    </Card.Root>
  )
}
