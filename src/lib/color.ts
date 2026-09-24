function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '')
  const value = clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean
  const num = Number.parseInt(value, 16)
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 }
}

function toHex(n: number): string {
  return Math.max(0, Math.min(255, Math.round(n)))
    .toString(16)
    .padStart(2, '0')
}

/** Assombrit une couleur vers le noir d'une fraction (0-1) — utilisé pour distinguer les découpes des carreaux entiers sans changer de teinte. */
export function darken(hex: string, amount: number): string {
  const { r, g, b } = hexToRgb(hex)
  const mix = (c: number) => c * (1 - amount)
  return `#${toHex(mix(r))}${toHex(mix(g))}${toHex(mix(b))}`
}
