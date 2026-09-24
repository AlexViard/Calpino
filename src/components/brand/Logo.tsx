import { Box, type BoxProps, useToken } from '@chakra-ui/react'

export function LogoMark({ size = 28, ...rest }: { size?: number } & BoxProps) {
  const [accent, contrast] = useToken('colors', ['accent.default', 'accent.contrast'])
  return (
    <Box flexShrink={0} {...rest}>
      <svg width={size} height={size} viewBox="0 0 64 64" role="presentation" aria-hidden="true">
        <rect width="64" height="64" rx="16" fill={accent} />
        <rect x="8" y="8" width="48" height="22" rx="4" fill={contrast} />
        <rect x="8" y="34" width="22" height="22" rx="4" fill={contrast} />
        <rect x="34" y="34" width="22" height="22" rx="4" fill={contrast} />
      </svg>
    </Box>
  )
}
