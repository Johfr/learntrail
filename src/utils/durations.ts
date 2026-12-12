import type { Day, Project } from '../types/planner.ts';

export const MAX_WORK_MINUTES = 23 * 60 + 59;
export const validWorkDuration = (minutes: number): boolean =>
    Number.isInteger(minutes) && minutes > 0 && minutes <= MAX_WORK_MINUTES;

/** Remove durations when their assignments disappear; keep the optional field absent when empty. */
export function pruneDayDurations(day: Day): void {
    if (!day.durations) return;
    day.durations.forEach((durations, index) => {
        for (const id of Object.keys(durations)) {
            if (!day.slots[index].includes(id)) delete durations[id];
        }
    });
    if (day.durations.every(durations => Object.keys(durations).length === 0)) delete day.durations;
}

export function setWorkDuration(day: Day, index: number, subjectId: string, minutes: number | undefined): void {
    if (!day.slots[index]?.includes(subjectId)) return;
    if (minutes === undefined || minutes === 0) {
        if (day.durations) delete day.durations[index][subjectId];
        pruneDayDurations(day);
    } else if (validWorkDuration(minutes)) {
        day.durations ??= [{}, {}, {}];
        day.durations[index][subjectId] = minutes;
    }
}

export function workedTimeBySubject(project: Project) {
    const totals = new Map<string, number>();
    for (const [date, day] of Object.entries(project.days)) {
        if (date < project.start || date > project.end || !day.durations) continue;
        // Changing the day layout does not undo work already recorded in hidden moments.
        day.slots.forEach((slot, index) => {
            for (const id of slot) {
                const minutes = day.durations?.[index][id];
                if (minutes !== undefined && validWorkDuration(minutes)) {
                    totals.set(id, (totals.get(id) ?? 0) + minutes);
                }
            }
        });
    }
    return project.subjects
        .map(subject => ({ subject, minutes: totals.get(subject.id) ?? 0 }))
        .filter(total => total.minutes > 0);
}

export function formatWorkDuration(minutes: number): string {
    const hours = Math.floor(minutes / 60);
    const remainder = minutes % 60;
    if (!hours) return `${remainder}min`;
    return `${hours}h${remainder ? `${String(remainder).padStart(2, '0')}min` : ''}`;
}
