import Dexie, { type Table } from 'dexie'
import type { Project } from '@/types/project'

export class CalpinoDB extends Dexie {
  projects!: Table<Project, string>

  constructor() {
    super('calpino')
    this.version(1).stores({
      projects: 'id, name, updatedAt',
    })
  }
}

export const db = new CalpinoDB()
