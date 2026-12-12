import type { AnimationPauses, Workspace } from '../types/planner'
import { migrateDay } from '../utils/project.ts'

/** Async boundary: a remote adapter can replace localStorage without changing the UI. */
export interface WorkspaceRepository {
  load(): Promise<Workspace | null>
  save(workspace: Workspace): Promise<void>
  clear(): Promise<void>
}

export const defaultAnimationPauses = (): AnimationPauses => ({
  all: false,
  decor: false,
  companion: false,
  extras: false,
})

export const emptyWorkspace = (): Workspace => ({
  version: 2,
  profile: null,
  projects: [],
  dark: false,
  animationPauses: defaultAnimationPauses(),
})

const KEY = 'learntrail.workspace.v1'

export class LocalWorkspaceRepository implements WorkspaceRepository {
  private readonly storage: Storage

  constructor(storage: Storage) {
    this.storage = storage
  }

  async load(): Promise<Workspace | null> {
    const raw = this.storage.getItem(KEY)
    if (!raw) return null
    const data: unknown = JSON.parse(raw)
    if (!data || typeof data !== 'object' || !('version' in data) || (data.version !== 1 && data.version !== 2) ||
      !('projects' in data) || !Array.isArray(data.projects) || !('profile' in data) ||
      !('dark' in data) || typeof data.dark !== 'boolean') {
      throw new Error('Données locales incompatibles. Les données existantes ne seront pas écrasées.')
    }
    const workspace = data as Workspace
    if (data.version === 1) {
      for (const project of workspace.projects) {
        for (const [key, day] of Object.entries(project.days)) project.days[key] = migrateDay(day)
      }
      workspace.version = 2
    }
    return workspace
  }

  async save(workspace: Workspace): Promise<void> {
    this.storage.setItem(KEY, JSON.stringify(workspace))
  }

  async clear(): Promise<void> {
    this.storage.removeItem(KEY)
  }
}

// The future Firebase adapter belongs here, after explicit authentication/configuration.
export function createRepository(): WorkspaceRepository {
  if ((import.meta.env.VITE_STORAGE_DRIVER ?? 'local') !== 'local') {
    throw new Error('Seul le stockage local est implémenté dans cette version.')
  }
  return new LocalWorkspaceRepository(window.localStorage)
}
