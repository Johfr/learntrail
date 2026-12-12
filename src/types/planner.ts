export type DateKey = string;
export type Segments = 1 | 2 | 3;
export type WeekColumns = 1 | 2 | 3 | 4 | 5;
export type SymbolKey = 'plus' | 'cross' | 'triangle' | 'square' | 'diamond' | 'equals' | 'slash' | 'chevron' | 'star' | 'bars';
export type ThemeKey = 'studio' | 'forest' | 'forest-winter' | 'kawaii' | 'cosmic';
export type MascotKey = 'bear' | 'alien' | 'robot' | 'none';
export type FontKey = 'system' | 'rounded' | 'serif' | 'mono';
export type ToolbarPosition = 'above' | 'below';
export type AnimationCategory = 'decor' | 'companion' | 'extras';
export type AnimationPauseKey = 'all' | AnimationCategory;
export type AnimationPauses = Record<AnimationPauseKey, boolean>;
export interface Subject {
    id: string;
    name: string;
    symbol: SymbolKey;
    color: string;
}
export interface Day {
    segments?: Segments;
    slots: [
        string[],
        string[],
        string[]
    ];
    /** Optional worked minutes by subject, for each of the three moments. */
    durations?: [Record<string, number>, Record<string, number>, Record<string, number>];
}
export interface Appearance {
    theme: ThemeKey;
    border: string | null;
    background: string | null;
    font: FontKey;
    mascot: MascotKey;
    /** Legacy field retained in saved projects; motion is now controlled globally. */
    animations: boolean;
    toolbarPosition?: ToolbarPosition;
}
export interface ProjectSettings {
    segments: Segments;
    columns: WeekColumns;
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
    subjectsTitle?: string;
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
    version: 2;
    profile: Profile | null;
    projects: Project[];
    dark: boolean;
    animationPauses?: AnimationPauses;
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
