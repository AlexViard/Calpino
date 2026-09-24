import { Field, NumberInput } from '@chakra-ui/react'

interface NumberFieldProps {
  label: string
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  step?: number
  helperText?: string
}

export function NumberField({ label, value, onChange, min, max, step = 1, helperText }: NumberFieldProps) {
  return (
    <Field.Root>
      <Field.Label>{label}</Field.Label>
      <NumberInput.Root
        value={Number.isFinite(value) ? String(value) : ''}
        onValueChange={(details) => {
          if (!Number.isNaN(details.valueAsNumber)) onChange(details.valueAsNumber)
        }}
        min={min}
        max={max}
        step={step}
        width="full"
      >
        <NumberInput.Control />
        <NumberInput.Input />
      </NumberInput.Root>
      {helperText && <Field.HelperText>{helperText}</Field.HelperText>}
    </Field.Root>
  )
}
