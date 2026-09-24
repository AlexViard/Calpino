export interface TrowelOption {
  notchMm: number
  label: string
  kgPerM2: number
}

/** Consommation indicative mortier-colle par taille de spatule crantée. */
export const TROWEL_OPTIONS: TrowelOption[] = [
  { notchMm: 6, label: 'Peigne 6 mm — petit carreau', kgPerM2: 2.5 },
  { notchMm: 8, label: 'Peigne 8 mm — carreau moyen', kgPerM2: 3.5 },
  { notchMm: 10, label: 'Peigne 10 mm — grand carreau', kgPerM2: 4.5 },
  { notchMm: 12, label: 'Peigne 12 mm — très grand format', kgPerM2: 5.5 },
]

export function suggestTrowel(unitWidthMm: number, unitLengthMm: number): TrowelOption {
  const maxSide = Math.max(unitWidthMm, unitLengthMm)
  if (maxSide <= 150) return TROWEL_OPTIONS[0]
  if (maxSide <= 300) return TROWEL_OPTIONS[1]
  if (maxSide <= 600) return TROWEL_OPTIONS[2]
  return TROWEL_OPTIONS[3]
}

export interface AdhesiveEstimate {
  kgNeeded: number
  bags: number
}

/** Sacs de mortier-colle vendus en 25kg le plus souvent — marge de chute alignée sur celle du carrelage par défaut. */
export function estimateAdhesive(areaM2: number, kgPerM2: number, bagSizeKg = 25, marginPct = 10): AdhesiveEstimate {
  const kgNeeded = areaM2 * kgPerM2 * (1 + marginPct / 100)
  return { kgNeeded, bags: Math.ceil(kgNeeded / bagSizeKg) }
}
