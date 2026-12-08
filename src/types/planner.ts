export type DateKey = string;
export type Segments = 1 | 2 | 3;
export type SymbolKey = 'plus' | 'cross' | 'triangle' | 'square' | 'diamond' | 'equals' | 'slash' | 'chevron' | 'star' | 'bars';
export type ThemeKey = 'studio' | 'forest' | 'kawaii' | 'cosmic';
export type MascotKey = 'bear' | 'alien' | 'robot' | 'none';
export type FontKey = 'system' | 'rounded' | 'serif' | 'mono';
export interface Subject {
    id: string;
    name: string;
    symbol: SymbolKey;
    color: string;
}
export interface Day {
    segments?: Segments;
    slots: [
        string | null,
        string | null,
        string | null
    ];
}
export interface Appearance {
    theme: ThemeKey;
    border: string | null;
    background: string | null;
    font: FontKey;
    mascot: MascotKey;
    animations: boolean;
}
export interface ProjectSettings {
    segments: Segments;
    columns: Segments;
    order: 'row' | 'column';
    representation: 'symbol' | 'color' | 'both';
    appearance: Appearance;
}
export interface Project {
    id: string;
    title: string;
    start: DateKey;
    end: DateKey;
    subjects: Subject[];
    days: Record<DateKey, Day>;
    settings: ProjectSettings;
    createdAt: string;
    updatedAt: string;
}
export interface Profile {
    id: string;
    nickname: string;
}
export interface Workspace {
    version: 1;
    profile: Profile | null;
    projects: Project[];
    dark: boolean;
}
export interface ProjectDraft {
    title: string;
    start: DateKey;
    end: DateKey;
}
export interface Week {
    number: number;
    dates: (DateKey | null)[];
}
