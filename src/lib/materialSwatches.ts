import type { MaterialType } from '@/types/project'

export interface MaterialSwatch {
  id: string
  label: string
  color: string
  type: MaterialType
}

export const MATERIAL_SWATCHES: MaterialSwatch[] = [
  // Carrelage — pierre, béton, céramique
  { id: 'tile-white', label: 'Blanc cassé', color: '#F2EDE4', type: 'tile' },
  { id: 'tile-light-grey', label: 'Gris clair béton', color: '#C7C5C0', type: 'tile' },
  { id: 'tile-anthracite', label: 'Anthracite', color: '#4A4A48', type: 'tile' },
  { id: 'tile-travertine', label: 'Beige travertin', color: '#D9C7A8', type: 'tile' },
  { id: 'tile-terracotta', label: 'Terre cuite', color: '#C1704A', type: 'tile' },
  { id: 'tile-black', label: 'Noir mat', color: '#2B2B2B', type: 'tile' },
  { id: 'tile-duck-blue', label: 'Bleu canard', color: '#2F5D62', type: 'tile' },
  { id: 'tile-sage', label: 'Vert sauge', color: '#8A9A7B', type: 'tile' },

  // Parquet / stratifié — bois
  { id: 'wood-light-oak', label: 'Chêne clair', color: '#C9A374', type: 'flooring' },
  { id: 'wood-medium-oak', label: 'Chêne moyen', color: '#A87C4F', type: 'flooring' },
  { id: 'wood-walnut', label: 'Noyer', color: '#6B4A34', type: 'flooring' },
  { id: 'wood-smoked-grey', label: 'Gris fumé', color: '#8C8378', type: 'flooring' },
  { id: 'wood-wenge', label: 'Wengé', color: '#3B2A22', type: 'flooring' },
]

export function swatchesForType(type: MaterialType): MaterialSwatch[] {
  return MATERIAL_SWATCHES.filter((s) => s.type === type)
}

export function defaultColorForType(type: MaterialType): string {
  return type === 'tile' ? '#F2EDE4' : '#C9A374'
}
