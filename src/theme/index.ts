import { createSystem, defaultConfig, defineConfig } from '@chakra-ui/react'

const config = defineConfig({
  theme: {
    tokens: {
      fonts: {
        heading: {
          value:
            '"Manrope", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        },
        body: {
          value:
            '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        },
      },
      colors: {
        clay: {
          50: { value: '#FBF3EE' },
          100: { value: '#F5E1D4' },
          200: { value: '#EAC3AA' },
          300: { value: '#DEA47F' },
          400: { value: '#D08256' },
          500: { value: '#C1633C' },
          600: { value: '#A84F2E' },
          700: { value: '#863E25' },
          800: { value: '#632C1A' },
          900: { value: '#431D11' },
          950: { value: '#2A1109' },
        },
        sand: {
          50: { value: '#FBFAF8' },
          100: { value: '#F4F1EB' },
          200: { value: '#E9E3D8' },
          300: { value: '#D8CFBE' },
          400: { value: '#B8AC96' },
          500: { value: '#948872' },
          600: { value: '#726858' },
          700: { value: '#554D40' },
          800: { value: '#38332B' },
          900: { value: '#231F1A' },
          950: { value: '#16130F' },
        },
      },
    },
    semanticTokens: {
      colors: {
        bg: {
          canvas: { value: { _light: '{colors.sand.50}', _dark: '{colors.sand.950}' } },
          surface: { value: { _light: 'white', _dark: '{colors.sand.900}' } },
          subtle: { value: { _light: '{colors.sand.100}', _dark: '{colors.sand.800}' } },
        },
        border: {
          default: { value: { _light: '{colors.sand.200}', _dark: '{colors.sand.700}' } },
        },
        fg: {
          default: { value: { _light: '{colors.sand.800}', _dark: '{colors.sand.100}' } },
          muted: { value: { _light: '{colors.sand.600}', _dark: '{colors.sand.400}' } },
        },
        accent: {
          default: { value: { _light: '{colors.clay.600}', _dark: '{colors.clay.400}' } },
          emphasized: { value: { _light: '{colors.clay.700}', _dark: '{colors.clay.300}' } },
          subtle: { value: { _light: '{colors.clay.50}', _dark: '{colors.clay.950}' } },
          contrast: { value: { _light: 'white', _dark: '{colors.clay.950}' } },
        },
      },
    },
  },
})

export const system = createSystem(defaultConfig, config)
