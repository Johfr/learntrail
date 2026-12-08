import type { Day, Project, ProjectDraft, ProjectSettings, Segments, Subject } from '../types/planner.ts';
export const uid = (): string => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
export const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
export const blankDay = (): Day => ({ slots: [null, null, null] });
export const effectiveSegments = (project: Project, key: string): Segments => project.days[key]?.segments ?? project.settings.segments;
export const defaults = (): ProjectSettings => ({ segments: 2, columns: 2, order: 'column', representation: 'both', appearance: { theme: 'studio', border: null, background: null, font: 'system', mascot: 'bear', animations: true } });
export const defaultSubjects = (): Subject[] => [
    { id: uid(), name: 'Théorie', symbol: 'triangle', color: '#b8d8ba' }, { id: uid(), name: 'Pratique', symbol: 'plus', color: '#f5cf9b' }, { id: uid(), name: 'Lecture', symbol: 'square', color: '#bcd4f2' }, { id: uid(), name: 'Révision', symbol: 'diamond', color: '#e4c4ed' }, { id: uid(), name: 'Exercices', symbol: 'cross', color: '#f2bfc1' }, { id: uid(), name: 'Autre', symbol: 'equals', color: '#c7e2e0' }
];
export function makeProject(draft: ProjectDraft): Project {
    const now = new Date().toISOString();
    return { id: uid(), title: draft.title.trim(), start: draft.start, end: draft.end, subjects: defaultSubjects(), days: {}, settings: defaults(), createdAt: now, updatedAt: now };
}
export function deleteSubject(project: Project, id: string): void {
    project.subjects = project.subjects.filter(s => s.id !== id);
    for (const day of Object.values(project.days))
        day.slots = day.slots.map(slot => slot === id ? null : slot) as Day['slots'];
}
export function progress(project: Project): {
    filled: number;
    total: number;
    days: number;
} {
    let total = 0, filled = 0, days = 0;
    for (let d = new Date(`${project.start}T00:00:00Z`); d.toISOString().slice(0, 10) <= project.end; d.setUTCDate(d.getUTCDate() + 1)) {
        const key = d.toISOString().slice(0, 10);
        const count = effectiveSegments(project, key);
        const n = project.days[key]?.slots.slice(0, count).filter(Boolean).length ?? 0;
        total += count;
        filled += n;
        if (n)
            days++;
    }
    return { filled, total, days };
}
