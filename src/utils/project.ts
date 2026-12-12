import type { Day, Project, ProjectDraft, ProjectSettings, Segments, Subject } from '../types/planner.ts';
import { pruneDayDurations, validWorkDuration } from './durations.ts';
export const uid = (): string => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
export const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
export const MAX_SUBJECTS_PER_SLOT = 4;
export const blankDay = (): Day => ({ slots: [[], [], []] });
export const effectiveSegments = (project: Project, key: string): Segments => project.days[key]?.segments ?? project.settings.segments;
export const daySlotLabel = (segments: Segments, index: number): string => segments === 1
    ? 'Journée' : ['Matin', 'Après-midi', 'Soir'][index];

/** Upgrade single-subject assignments, including moments currently hidden by the day format. */
export function migrateDay(day: { segments?: Segments; slots: (string | null | string[])[] }): Day {
    const subjects = (index: number) => {
        const slot = day.slots[index];
        return typeof slot === 'string' ? [slot] : Array.isArray(slot) ? [...slot] : [];
    };
    return { ...day, slots: [subjects(0), subjects(1), subjects(2)] };
}

/** Apply a complete day atomically; reject invalid selections without modifying the project. */
export function updateDay(project: Project, key: string, day: Day): void {
    if (key < project.start || key > project.end || day.slots.length !== 3 ||
        (day.segments !== undefined && ![1, 2, 3].includes(day.segments))) return;
    const subjectIds = new Set(project.subjects.map(subject => subject.id));
    if (day.slots.some(slot => !Array.isArray(slot) || slot.length > MAX_SUBJECTS_PER_SLOT ||
        new Set(slot).size !== slot.length || slot.some(id => !subjectIds.has(id)))) return;
    if (day.durations && (day.durations.length !== 3 || day.durations.some((durations, index) =>
        Object.entries(durations).some(([id, minutes]) => !day.slots[index].includes(id) || !validWorkDuration(minutes))))) return;
    if (day.segments === undefined && day.slots.every(slot => slot.length === 0)) delete project.days[key];
    else {
        const next = clone(day);
        pruneDayDurations(next);
        project.days[key] = next;
    }
}
export const defaults = (): ProjectSettings => ({ segments: 2, columns: 2, order: 'column', representation: 'both', appearance: { theme: 'studio', border: null, background: null, font: 'system', mascot: 'bear', animations: true, toolbarPosition: 'above' } });
export const defaultSubjects = (): Subject[] => [
    { id: uid(), name: 'Révision', symbol: 'diamond', color: '#e4c4ed' },
    { id: uid(), name: 'Exercices', symbol: 'cross', color: '#f2bfc1' },
    { id: uid(), name: 'Autres', symbol: 'equals', color: '#c7e2e0' },
];
export function makeProject(draft: ProjectDraft): Project {
    const now = new Date().toISOString();
    return { id: uid(), title: draft.title.trim(), start: draft.start, end: draft.end, subjects: defaultSubjects(), days: {}, settings: defaults(), createdAt: now, updatedAt: now };
}
export function deleteSubject(project: Project, id: string): void {
    deleteSubjects(project, [id]);
}
/** Remove a complete selection in one pass, including hidden and out-of-period assignments. */
export function deleteSubjects(project: Project, subjectIds: string[]): void {
    const existingIds = new Set(project.subjects.map(subject => subject.id));
    if (!subjectIds.length || subjectIds.some(id => !existingIds.has(id))) return;
    const removedIds = new Set(subjectIds);
    project.subjects = project.subjects.filter(subject => !removedIds.has(subject.id));
    for (const day of Object.values(project.days)) {
        day.slots = day.slots.map(slot => slot.filter(id => !removedIds.has(id))) as Day['slots'];
        pruneDayDurations(day);
    }
}
export function reorderSubjects(project: Project, subjectIds: string[]): void {
    const subjectsById = new Map(project.subjects.map(subject => [subject.id, subject]));
    if (subjectIds.length !== project.subjects.length ||
        new Set(subjectIds).size !== subjectIds.length ||
        subjectIds.some(id => !subjectsById.has(id))) return;
    project.subjects = subjectIds.map(id => subjectsById.get(id)!);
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
        const n = project.days[key]?.slots.slice(0, count).filter(slot => slot.length > 0).length ?? 0;
        total += count;
        filled += n;
        if (n)
            days++;
    }
    return { filled, total, days };
}
