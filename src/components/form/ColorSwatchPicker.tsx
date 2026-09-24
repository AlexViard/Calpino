import { Box, Field, Flex, Input } from '@chakra-ui/react'
import { swatchesForType } from '@/lib/materialSwatches'
import type { MaterialType } from '@/types/project'

interface ColorSwatchPickerProps {
  materialType: MaterialType
  value: string
  onChange: (color: string) => void
}

export function ColorSwatchPicker({ materialType, value, onChange }: ColorSwatchPickerProps) {
  const swatches = swatchesForType(materialType)

  return (
    <Field.Root>
      <Field.Label>Couleur / finition</Field.Label>
      <Flex gap={2} wrap="wrap" align="center">
        {swatches.map((s) => {
          const selected = value.toLowerCase() === s.color.toLowerCase()
          return (
            <Box
              key={s.id}
              as="button"
              title={s.label}
              aria-label={s.label}
              onClick={() => onChange(s.color)}
              w="1.75rem"
              h="1.75rem"
              flexShrink={0}
              borderRadius="full"
              bg={s.color}
              borderWidth={selected ? '2px' : '1px'}
              borderColor={selected ? 'accent.default' : 'border.default'}
              boxShadow={selected ? 'sm' : undefined}
              cursor="pointer"
            />
          )
        })}
        <Input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-label="Autre couleur"
          title="Autre couleur"
          w="2.25rem"
          h="1.75rem"
          p="1px"
          borderRadius="md"
          cursor="pointer"
        />
      </Flex>
    </Field.Root>
  )
}
