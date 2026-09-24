import { useToken } from '@chakra-ui/react'
import { useRef } from 'react'
import { boundingBox } from '@/lib/geometry'
import type { LayoutResult } from '@/engine/layout'
import { darken } from '@/lib/color'
import type { Obstacle, Opening, Point } from '@/types/project'

function centroid(points: Point[]): Point {
  const sum = points.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }), { x: 0, y: 0 })
  return { x: sum.x / points.length, y: sum.y / points.length }
}

function pointsToPath(points: Point[]): string {
  return `M ${points.map((p) => `${p.x},${p.y}`).join(' L ')} Z`
}

function wallPoint(contour: Point[], segmentIndex: number, offset: number): { point: Point; nx: number; ny: number } {
  const a = contour[segmentIndex % contour.length]
  const b = contour[(segmentIndex + 1) % contour.length]
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len = Math.hypot(dx, dy) || 1
  const ux = dx / len
  const uy = dy / len
  const t = Math.min(Math.max(offset, 0), len)
  return { point: { x: a.x + ux * t, y: a.y + uy * t }, nx: ux, ny: uy }
}

interface RoomSvgProps {
  contour: Point[]
  openings?: Opening[]
  obstacles?: Obstacle[]
  openSegments?: number[]
  layout?: LayoutResult
  /** Couleur du matériau posé — les carreaux entiers l'utilisent telle quelle, les
   * découpes en légèrement assombri pour rester distinguables. */
  materialColor?: string
  /** Numéro de gabarit de découpe par fragment (voir cutFragmentLabels), affiché
   * directement sur chaque découpe pour savoir laquelle est laquelle sur le plan. */
  cutLabels?: (number | null)[]
  editable?: boolean
  showWallNumbers?: boolean
  onContourChange?: (contour: Point[]) => void
  highlightSegmentIndex?: number
}

export function RoomSvg({
  contour,
  openings = [],
  obstacles = [],
  openSegments = [],
  layout,
  materialColor,
  cutLabels,
  editable = false,
  showWallNumbers = false,
  onContourChange,
  highlightSegmentIndex,
}: RoomSvgProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const dragIndex = useRef<number | null>(null)
  const [accentSubtle, accentDefault, fgMuted, fgDefault, bgCanvas, bgSurface, borderDefault] = useToken('colors', [
    'accent.subtle',
    'accent.default',
    'fg.muted',
    'fg.default',
    'bg.canvas',
    'bg.surface',
    'border.default',
  ])

  if (contour.length < 2) return null

  const fullFill = materialColor ?? accentSubtle
  const cutFill = materialColor ? darken(materialColor, 0.22) : accentDefault

  const padding = 300
  const box = boundingBox(contour)
  const width = box.maxX - box.minX + padding * 2
  const height = box.maxY - box.minY + padding * 2
  const viewBox = `${box.minX - padding} ${box.minY - padding} ${width} ${height}`
  const strokeWidth = Math.max(width, height) / 250

  const toMm = (clientX: number, clientY: number): Point => {
    const svg = svgRef.current
    if (!svg) return { x: 0, y: 0 }
    const ctm = svg.getScreenCTM()
    if (!ctm) return { x: 0, y: 0 }
    const pt = svg.createSVGPoint()
    pt.x = clientX
    pt.y = clientY
    const local = pt.matrixTransform(ctm.inverse())
    return { x: Math.round(local.x / 10) * 10, y: Math.round(local.y / 10) * 10 }
  }

  const handlePointerMove = (e: React.PointerEvent) => {
    if (dragIndex.current === null || !onContourChange) return
    const next = [...contour]
    next[dragIndex.current] = toMm(e.clientX, e.clientY)
    onContourChange(next)
  }

  const endDrag = () => {
    dragIndex.current = null
  }

  return (
    <svg
      ref={svgRef}
      viewBox={viewBox}
      width="100%"
      style={{ touchAction: editable ? 'none' : undefined, display: 'block' }}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerLeave={endDrag}
    >
      {layout?.fragments.map((f, i) => (
        <path
          key={i}
          d={pointsToPath(f.corners)}
          fill={f.kind === 'full' ? fullFill : cutFill}
          stroke={borderDefault}
          strokeWidth={strokeWidth / 2}
        />
      ))}

      {cutLabels &&
        layout?.fragments.map((f, i) => {
          const label = cutLabels[i]
          if (label === null || label === undefined) return null
          const c = centroid(f.corners)
          return (
            <g key={`label-${i}`}>
              <circle cx={c.x} cy={c.y} r={strokeWidth * 2.6} fill={bgSurface} stroke={fgDefault} strokeWidth={strokeWidth * 0.35} />
              <text
                x={c.x}
                y={c.y}
                fontSize={strokeWidth * 3.4}
                fontWeight={700}
                fill={fgDefault}
                textAnchor="middle"
                dominantBaseline="central"
                style={{ userSelect: 'none' }}
              >
                {label}
              </text>
            </g>
          )
        })}

      {obstacles.map((o) => (
        <path
          key={o.id}
          d={pointsToPath(o.polygon)}
          fill={fgMuted}
          fillOpacity={0.5}
          stroke={fgDefault}
          strokeWidth={strokeWidth / 2}
        />
      ))}

      {contour.map((point, i) => {
        const next = contour[(i + 1) % contour.length]
        const isHighlighted = highlightSegmentIndex === i
        const isOpen = openSegments.includes(i)
        return (
          <line
            key={i}
            x1={point.x}
            y1={point.y}
            x2={next.x}
            y2={next.y}
            stroke={isHighlighted ? accentDefault : isOpen ? fgMuted : fgDefault}
            strokeWidth={isHighlighted ? strokeWidth * 2 : strokeWidth}
            strokeDasharray={isOpen ? `${strokeWidth * 2} ${strokeWidth * 2}` : undefined}
            strokeLinecap="round"
          />
        )
      })}

      {openings.map((o) => {
        const start = wallPoint(contour, o.segmentIndex, o.offsetFromStart)
        const end = wallPoint(contour, o.segmentIndex, o.offsetFromStart + o.width)
        return (
          <line
            key={o.id}
            x1={start.point.x}
            y1={start.point.y}
            x2={end.point.x}
            y2={end.point.y}
            stroke={bgCanvas}
            strokeWidth={strokeWidth * 1.6}
            strokeLinecap="butt"
          />
        )
      })}

      {editable &&
        contour.map((point, i) => (
          <circle
            key={i}
            cx={point.x}
            cy={point.y}
            r={strokeWidth * 3}
            fill={bgSurface}
            stroke={accentDefault}
            strokeWidth={strokeWidth}
            style={{ cursor: 'grab' }}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId)
              dragIndex.current = i
            }}
          />
        ))}

      {showWallNumbers &&
        (() => {
          const center = centroid(contour)
          return contour.map((point, i) => {
            const next = contour[(i + 1) % contour.length]
            const mid = { x: (point.x + next.x) / 2, y: (point.y + next.y) / 2 }
            const out = { x: mid.x - center.x, y: mid.y - center.y }
            const len = Math.hypot(out.x, out.y) || 1
            const label = { x: mid.x + (out.x / len) * strokeWidth * 7, y: mid.y + (out.y / len) * strokeWidth * 7 }
            const isOpen = openSegments.includes(i)
            return (
              <g key={i} opacity={isOpen ? 0.5 : 1}>
                <circle cx={label.x} cy={label.y} r={strokeWidth * 3.2} fill={highlightSegmentIndex === i ? accentDefault : bgSurface} stroke={fgDefault} strokeWidth={strokeWidth * 0.4} />
                <text
                  x={label.x}
                  y={label.y}
                  fontSize={strokeWidth * 4}
                  fill={highlightSegmentIndex === i ? bgSurface : fgDefault}
                  textAnchor="middle"
                  dominantBaseline="central"
                  style={{ userSelect: 'none' }}
                >
                  {i + 1}
                </text>
              </g>
            )
          })
        })()}
    </svg>
  )
}
