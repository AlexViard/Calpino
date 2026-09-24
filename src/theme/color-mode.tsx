import { IconButton, type IconButtonProps } from '@chakra-ui/react'
import { forwardRef } from 'react'
import { useColorMode } from './use-color-mode'

function SunIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="4" />
      <path
        strokeLinecap="round"
        d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"
      />
    </svg>
  )
}

function MoonIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
      <path d="M20.35 14.5a8.5 8.5 0 1 1-9.85-11 7 7 0 0 0 9.85 11Z" />
    </svg>
  )
}

export const ColorModeButton = forwardRef<HTMLButtonElement, Omit<IconButtonProps, 'aria-label'>>(
  function ColorModeButton(props, ref) {
    const { colorMode, toggleColorMode } = useColorMode()
    return (
      <IconButton
        ref={ref}
        onClick={toggleColorMode}
        variant="ghost"
        aria-label="Changer de thème"
        size="sm"
        color="fg.muted"
        {...props}
      >
        {colorMode === 'dark' ? <SunIcon /> : <MoonIcon />}
      </IconButton>
    )
  },
)
