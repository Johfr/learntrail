import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { AnimationCategory, AnimationPauseKey, Day, Project, ProjectDraft, Workspace, Subject } from '../types/planner'
import { createRepository, defaultAnimationPauses, emptyWorkspace, type WorkspaceRepository } from '../services/workspaceRepository'
import { clone, uid, makeProject, deleteSubject, deleteSubjects, updateDay, reorderSubjects as applySubjectOrder } from '../utils/project'
import { validRange } from '../utils/dates'

const HISTORY_LIMIT = 40
interface ProjectHistory { past: Project[]; future: Project[] }

export const useWorkspaceStore = defineStore('workspace', () => {
  const workspace = ref<Workspace>(emptyWorkspace())
  const error = ref('')
  const saved = ref(false)
  const ready = ref(false)
  const blocked = ref(false)
  const history = ref<Record<string, ProjectHistory>>({})
  let repository: WorkspaceRepository | undefined
  let queue = Promise.resolve()
  let revision = 0

  const profile = computed(() => workspace.value.profile)
  const projects = computed(() => workspace.value.projects)
  const dark = computed(() => workspace.value.dark)
  const animationPauses = computed(() => ({ ...defaultAnimationPauses(), ...workspace.value.animationPauses }))

  function isAnimationPaused(category: AnimationCategory) {
    return animationPauses.value.all || animationPauses.value[category]
  }

  function setAnimationPaused(key: AnimationPauseKey, paused: boolean) {
    if (animationPauses.value[key] === paused) return
    workspace.value.animationPauses = { ...animationPauses.value, [key]: paused }
    persist()
  }

  async function init() {
    if (ready.value) return
    try {
      repository = createRepository()
      workspace.value = (await repository.load()) ?? emptyWorkspace()
      saved.value = true
    } catch (e) {
      blocked.value = true
      error.value = e instanceof Error ? e.message : 'Lecture impossible.'
    } finally {
      ready.value = true
    }
  }

  /** A serialized write queue preserves ordering with either local or future remote storage. */
  function persist() {
    saved.value = false
    if (blocked.value) return
    const snapshot = clone(workspace.value)
    const currentRevision = ++revision
    queue = queue.then(async () => {
      try {
        if (!repository) throw new Error('Stockage indisponible')
        await repository.save(snapshot)
        if (currentRevision === revision) {
          error.value = ''
          saved.value = true
        }
      } catch {
        error.value = 'Sauvegarde impossible. Exportez vos données avant de quitter.'
      }
    })
  }

  function register(nickname: string) {
    if (!nickname.trim() || profile.value) return
    workspace.value.profile = { id: uid(), nickname: nickname.trim() }
    persist()
  }

  function renameProfile(nickname: string) {
    if (!workspace.value.profile || !nickname.trim()) return
    workspace.value.profile.nickname = nickname.trim()
    persist()
  }

  async function resetWorkspace() {
    try {
      await queue
      if (!repository) throw new Error('Stockage indisponible')
      await repository.clear()
      workspace.value = emptyWorkspace()
      history.value = {}
      blocked.value = false
      error.value = ''
      saved.value = true
    } catch {
      error.value = 'Suppression impossible.'
    }
  }

  function toggleDark() {
    workspace.value.dark = !workspace.value.dark
    persist()
  }

  function getProject(id: string) {
    return projects.value.find(p => p.id === id)
  }

  function assertDraft(draft: ProjectDraft) {
    if (!draft.title.trim() || !validRange(draft.start, draft.end)) {
      throw new Error('Titre ou période invalide.')
    }
  }

  function createProject(draft: ProjectDraft) {
    assertDraft(draft)
    const project = makeProject(draft)
    workspace.value.projects.push(project)
    persist()
    return project.id
  }

  function removeProject(id: string) {
    workspace.value.projects = projects.value.filter(p => p.id !== id)
    delete history.value[id]
    persist()
  }

  function duplicateProject(id: string) {
    const source = getProject(id)
    if (!source) return
    const project = clone(source)
    project.id = uid()
    project.title += ' (copie)'
    project.createdAt = project.updatedAt = new Date().toISOString()
    workspace.value.projects.push(project)
    persist()
    return project.id
  }

  /** All undoable changes pass through this transaction boundary. */
  function commit(id: string, mutate: (draft: Project) => void) {
    const project = getProject(id)
    if (!project) return
    const next = clone(project)
    mutate(next)
    if (JSON.stringify(next) === JSON.stringify(project)) return
    const h = history.value[id] ?? (history.value[id] = { past: [], future: [] })
    h.past.push(clone(project))
    if (h.past.length > HISTORY_LIMIT) h.past.shift()
    h.future = []
    next.updatedAt = new Date().toISOString()
    workspace.value.projects = projects.value.map(p => p.id === id ? next : p)
    persist()
  }

  function travel(id: string, direction: 'undo' | 'redo') {
    const project = getProject(id)
    const h = history.value[id]
    if (!project || !h) return
    const from = direction === 'undo' ? h.past : h.future
    const to = direction === 'undo' ? h.future : h.past
    const next = from.pop()
    if (!next) return
    to.push(clone(project))
    workspace.value.projects = projects.value.map(p => p.id === id ? next : p)
    persist()
  }

  function editProject(id: string, draft: ProjectDraft) {
    assertDraft(draft)
    commit(id, project => {
      project.title = draft.title.trim()
      project.start = draft.start
      project.end = draft.end
    })
  }

  function saveSubject(id: string, subject: Subject) {
    if (!subject.name.trim()) return
    commit(id, project => {
      const next = { ...subject, name: subject.name.trim() }
      const index = project.subjects.findIndex(item => item.id === next.id)
      if (index === -1) project.subjects.push(next)
      else project.subjects[index] = next
    })
  }

  function removeSubject(id: string, subjectId: string) {
    commit(id, project => deleteSubject(project, subjectId))
  }

  function removeSubjects(id: string, subjectIds: string[]) {
    commit(id, project => deleteSubjects(project, subjectIds))
  }

  function renameSubjectsTitle(id: string, title: string) {
    const next = title.trim()
    if (!next) return
    commit(id, project => { project.subjectsTitle = next })
  }

  function reorderSubjects(id: string, subjectIds: string[]) {
    commit(id, project => applySubjectOrder(project, subjectIds))
  }

  function saveDay(id: string, key: string, day: Day) {
    commit(id, project => updateDay(project, key, day))
  }

  function exportData() {
    let content = JSON.stringify(clone(workspace.value), null, 2)
    if (blocked.value) {
      try { content = window.localStorage.getItem('learntrail.workspace.v1') ?? content } catch { /* in-memory fallback */ }
    }
    const blob = new Blob([content], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'learntrail-sauvegarde.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return {
    workspace, profile, projects, dark, animationPauses, error, saved, ready, blocked, history,
    isAnimationPaused, setAnimationPaused,
    init, persist, register, renameProfile, resetWorkspace, toggleDark, getProject,
    createProject, removeProject, duplicateProject, commit, travel, editProject,
    saveSubject, removeSubject, removeSubjects, renameSubjectsTitle, reorderSubjects, saveDay, exportData,
  }
})
