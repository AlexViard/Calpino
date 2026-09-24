import { describe, expect, it } from 'vitest'
import { toCsv } from './csv'

describe('toCsv', () => {
  it('builds a semicolon-separated CSV with a UTF-8 BOM', () => {
    const csv = toCsv(['Largeur', 'Longueur'], [[60, 60], [42, 60]])
    expect(csv.startsWith('﻿')).toBe(true)
    expect(csv).toContain('Largeur;Longueur')
    expect(csv).toContain('60;60')
    expect(csv).toContain('42;60')
  })

  it('quotes cells containing the delimiter', () => {
    const csv = toCsv(['Nom'], [['Mur 1; salon']])
    expect(csv).toContain('"Mur 1; salon"')
  })
})
