import { create } from 'zustand'

const STORAGE_KEY = 'calpino.groq-api-key'

// Repli pratique en dev local (.env.local, jamais commité) — un utilisateur qui
// enregistre sa propre clé via les réglages prend toujours le dessus dessus.
const envKey: string = import.meta.env.VITE_GROQ_API_KEY ?? ''

function readStoredKey(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? envKey
  } catch {
    return envKey
  }
}

interface GroqSettingsState {
  apiKey: string
  setApiKey: (key: string) => void
  clearApiKey: () => void
}

export const useGroqSettingsStore = create<GroqSettingsState>((set) => ({
  apiKey: readStoredKey(),
  setApiKey: (key) => {
    try {
      localStorage.setItem(STORAGE_KEY, key)
    } catch {
      /* stockage indisponible (navigation privée...) — la clé reste utilisable pour la session en cours */
    }
    set({ apiKey: key })
  },
  clearApiKey: () => {
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* voir setApiKey */
    }
    set({ apiKey: '' })
  },
}))
