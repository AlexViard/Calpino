/** Valeurs internes toujours en millimètres ; affichage en centimètres. */

export function mmToCm(mm: number): number {
  return mm / 10
}

export function cmToMm(cm: number): number {
  return cm * 10
}

export function formatCm(mm: number, fractionDigits = 1): string {
  return `${mmToCm(mm).toFixed(fractionDigits)} cm`
}

export function formatM2(mm2: number, fractionDigits = 2): string {
  const m2 = mm2 / 1_000_000
  return `${m2.toFixed(fractionDigits)} m²`
}
