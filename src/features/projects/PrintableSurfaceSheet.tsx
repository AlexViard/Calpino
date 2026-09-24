import { createPortal } from 'react-dom'
import type { LayoutResult } from '@/engine/layout'
import { RoomSvg } from '@/features/rooms/RoomSvg'
import { estimateAdhesive, suggestTrowel } from '@/lib/adhesive'
import { cutFragmentLabels } from '@/lib/cutLabels'
import { formatCm, formatM2 } from '@/lib/units'
import type { Point, Surface } from '@/types/project'

interface PrintableSurfaceSheetProps {
  projectName: string
  surface: Surface
  contour: Point[]
  layout: LayoutResult
}

const styles = {
  page: { fontFamily: 'system-ui, sans-serif', color: '#16130F', background: '#fff', padding: '16mm', maxWidth: '190mm' },
  h1: { fontSize: '20px', margin: '0 0 2px', fontWeight: 700 },
  sub: { fontSize: '12px', color: '#554D40', margin: '0 0 16px' },
  h2: { fontSize: '14px', fontWeight: 700, margin: '18px 0 6px', borderBottom: '1px solid #D8CFBE', paddingBottom: '4px' },
  p: { fontSize: '12px', lineHeight: 1.5, margin: '0 0 6px' },
  plan: { border: '1px solid #D8CFBE', margin: '8px 0' },
  table: { width: '100%', borderCollapse: 'collapse' as const, fontSize: '12px' },
  th: { textAlign: 'left' as const, borderBottom: '1px solid #16130F', padding: '4px 6px' },
  td: { borderBottom: '1px solid #E9E3D8', padding: '4px 6px' },
  tdWarn: { color: '#B42318', fontWeight: 600 },
}

export function PrintableSurfaceSheet({ projectName, surface, contour, layout }: PrintableSurfaceSheetProps) {
  const { material } = surface
  const totalCuts = layout.cutGroups.reduce((n, g) => n + g.count, 0)
  const orderedCuts = [...layout.cutGroups].sort((a, b) => b.width * b.length - a.width * a.length)
  const boxCount = material.unitsPerBox ? Math.ceil(layout.tilesToBuy / material.unitsPerBox) : null
  const isTile = material.type === 'tile'
  const materialWordPlural = isTile ? 'carreaux' : 'lames'
  const trowel = isTile ? suggestTrowel(material.unitWidth, material.unitLength) : null
  const adhesive = trowel ? estimateAdhesive(layout.usableAreaMm2 / 1_000_000, trowel.kgPerM2) : null

  return createPortal(
    <div className="print-sheet">
      <div style={styles.page}>
        <h1 style={styles.h1}>
          {projectName} — {surface.name}
        </h1>
        <p style={styles.sub}>
          {material.type === 'tile' ? 'Carrelage' : 'Parquet / stratifié'} {formatCm(material.unitWidth)} ×{' '}
          {formatCm(material.unitLength)} — motif {surface.pattern.pattern === 'straight' ? 'droit' : surface.pattern.pattern === 'brick' ? 'quinconce' : 'diagonal'}
        </p>

        <div style={styles.plan}>
          <RoomSvg contour={contour} layout={layout} materialColor={material.color} cutLabels={cutFragmentLabels(layout)} />
        </div>

        <h2 style={styles.h2}>Quantités</h2>
        <p style={styles.p}>
          {formatM2(layout.usableAreaMm2)} à couvrir — {layout.fullCount} entiers + {totalCuts} découpes ={' '}
          {layout.fullCount + totalCuts} {materialWordPlural} nécessaires.
        </p>
        <p style={styles.p}>
          <strong>
            Commander {layout.tilesToBuy} {materialWordPlural}
          </strong>{' '}
          (≈ {formatM2(layout.tilesToBuy * material.unitWidth * material.unitLength)}, marge de{' '}
          {material.wasteMarginPct}% incluse){boxCount ? ` — soit ${boxCount} boîte(s) de ${material.unitsPerBox}` : ''}.
        </p>
        {adhesive && trowel && (
          <p style={styles.p}>
            Mortier-colle ({trowel.label}) : ≈ {adhesive.kgNeeded.toFixed(1)} kg, soit {adhesive.bags} sac(s) de 25 kg.
          </p>
        )}

        {orderedCuts.length > 0 && (
          <>
            <h2 style={styles.h2}>Découpes (repères numérotés sur le plan ci-dessus)</h2>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>N°</th>
                  <th style={styles.th}>Dimensions</th>
                  <th style={styles.th}>Quantité</th>
                  <th style={styles.th}></th>
                </tr>
              </thead>
              <tbody>
                {orderedCuts.map((g, i) => (
                  <tr key={i}>
                    <td style={styles.td}>{i + 1}</td>
                    <td style={styles.td}>
                      {formatCm(g.width)} × {formatCm(g.length)}
                    </td>
                    <td style={styles.td}>{g.count}</td>
                    <td style={{ ...styles.td, ...(g.belowMinCut ? styles.tdWarn : {}) }}>
                      {g.belowMinCut ? 'découpe fine — vérifier' : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </div>
    </div>,
    document.body,
  )
}
