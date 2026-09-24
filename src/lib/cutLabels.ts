import type { LayoutResult } from '@/engine/layout'

/**
 * Associe à chaque fragment de `layout.fragments` le numéro de son "gabarit" de
 * découpe (même tri — la plus grande découpe d'abord — que la liste numérotée du
 * guide de pose et de la fiche récap), pour pouvoir repérer chaque découpe sur le
 * plan. `null` pour les carreaux entiers.
 */
export function cutFragmentLabels(layout: LayoutResult): (number | null)[] {
  const sortedGroups = [...layout.cutGroups].sort((a, b) => b.width * b.length - a.width * a.length)
  const indexByKey = new Map(sortedGroups.map((g, i) => [`${g.width}x${g.length}`, i + 1]))
  return layout.fragments.map((f) =>
    f.kind === 'cut' && f.cutSize ? (indexByKey.get(`${f.cutSize.width}x${f.cutSize.length}`) ?? null) : null,
  )
}
