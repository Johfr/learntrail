import type { Workspace } from '../types/planner'

/** Async boundary: a remote adapter can replace localStorage without changing the UI. */
export interface WorkspaceRepository {
  load(): Promise<Workspace | null>
  save(workspace: Workspace): Promise<void>
  clear(): Promise<void>
}

export const emptyWorkspace = (): Workspace => ({
  version: 1,
  profile: null,
  projects: [],
  dark: false,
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
    if (!data || typeof data !== 'object' || !('version' in data) || data.version !== 1 ||
      !('projects' in data) || !Array.isArray(data.projects) || !('profile' in data) ||
      !('dark' in data) || typeof data.dark !== 'boolean') {
      throw new Error('Données locales incompatibles. Les données existantes ne seront pas écrasées.')
    }
    return data as Workspace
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
