import type { DateKey, Week } from '../types/planner.ts';
const DAY = 86400000;
export const toDate = (key: DateKey): Date => new Date(`${key}T00:00:00Z`);
export const keyOf = (date: Date): DateKey => date.toISOString().slice(0, 10);
export const today = (): DateKey => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
export const addDays = (key: DateKey, n: number): DateKey => keyOf(new Date(toDate(key).getTime() + n * DAY));
export const daysBetween = (start: DateKey, end: DateKey): number => Math.round((toDate(end).getTime() - toDate(start).getTime()) / DAY) + 1;
export const validDate = (key: DateKey): boolean => /^\d{4}-\d{2}-\d{2}$/.test(key) && Number.isFinite(toDate(key).getTime()) && keyOf(toDate(key)) === key;
export function validRange(start: DateKey, end: DateKey): boolean {
    return validDate(start) && validDate(end) && start <= end && daysBetween(start, end) <= 1096;
}
export const dateLabel = (key: DateKey): string => new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' }).format(toDate(key));
export const shortDate = (key: DateKey): string => new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'short', timeZone: 'UTC' }).format(toDate(key));
export const longDate = (key: DateKey): string => new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(toDate(key));
export function weeksFor(start: DateKey, end: DateKey): Week[] {
    if (!validRange(start, end))
        return [];
    const monday = addDays(start, -((toDate(start).getUTCDay() + 6) % 7));
    const result: Week[] = [];
    for (let cursor = monday; cursor <= end; cursor = addDays(cursor, 7))
        result.push({ number: result.length + 1, dates: Array.from({ length: 7 }, (_, i) => {
                const key = addDays(cursor, i);
                return key >= start && key <= end ? key : null;
            }) });
    return result;
}
export function arrangeWeeks<T>(weeks: T[], columns: number, order: 'row' | 'column'): (T | null)[] {
    if (order === 'row' || columns === 1)
        return weeks;
    const rows = Math.ceil(weeks.length / columns);
    const rowsPerColumn = Math.floor(weeks.length / columns);
    const longerColumns = weeks.length % columns;
    return Array.from({ length: rows * columns }, (_, i) => {
        const column = i % columns;
        const row = Math.floor(i / columns);
        const columnLength = rowsPerColumn + (column < longerColumns ? 1 : 0);
        if (row >= columnLength) return null;
        const start = column * rowsPerColumn + Math.min(column, longerColumns);
        return weeks[start + row];
    });
}
