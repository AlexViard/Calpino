import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import App from './App'
import { db } from './db/db'

afterEach(async () => {
  await db.projects.clear()
})

describe('App — parcours projet (Lot 1)', () => {
  it('crée un projet, modifie la pièce, ajoute un mur, revient à la liste, et persiste dans Dexie', async () => {
    const user = userEvent.setup()
    render(<App />)

    expect(await screen.findByText("Aucun projet pour l'instant")).toBeTruthy()

    await user.click(screen.getByRole('button', { name: 'Nouveau projet' }))
    await user.type(screen.getByPlaceholderText(/Salle de bain/), 'Salle de bain Lilas')
    await user.click(screen.getByRole('button', { name: 'Créer' }))

    expect(await screen.findByText('Pièce')).toBeTruthy()

    const widthField = screen.getByLabelText('Largeur (cm)') as HTMLInputElement
    await user.clear(widthField)
    await user.type(widthField, '500')
    await user.tab()
    expect(widthField.value).toBe('500')

    await user.click(screen.getByRole('button', { name: '+ Mur' }))
    expect(screen.getAllByText('Mur').length).toBeGreaterThan(0)

    await user.click(screen.getByRole('button', { name: 'Retour aux projets' }))

    expect(await screen.findByText('Salle de bain Lilas')).toBeTruthy()
    const card = screen.getByText('Salle de bain Lilas').closest('div')!
    expect(within(card.parentElement!.parentElement!).getByText(/500(\.0)? cm/)).toBeTruthy()

    await new Promise((resolve) => setTimeout(resolve, 500))
    const stored = await db.projects.toArray()
    expect(stored).toHaveLength(1)
    expect(stored[0].name).toBe('Salle de bain Lilas')
    expect(stored[0].surfaces).toHaveLength(2)
  })
})
