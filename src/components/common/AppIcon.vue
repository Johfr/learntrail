<script setup lang="ts">
import type { SymbolKey } from '../../types/planner';
withDefaults(defineProps<{
    name: SymbolKey | string;
    size?: number;
}>(), { size: 20 });
const paths: Record<string, string> = { plus: 'M12 5v14M5 12h14', cross: 'm5 5 14 14M19 5 5 19', triangle: 'M12 4 21 20H3Z', square: 'M5 5h14v14H5Z', diamond: 'm12 3 9 9-9 9-9-9Z', equals: 'M5 9h14M5 15h14', slash: 'M6 19 18 5', chevron: 'm5 15 7-7 7 7', star: 'm12 3 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z', bars: 'M6 5v14M12 5v14M18 5v14', menu: 'M4 6h16M4 12h16M4 18h16', sun: 'M12 3v2M12 19v2M3 12h2M19 12h2M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0', moon: 'M20 15a9 9 0 0 1-11-11 9 9 0 1 0 11 11Z', arrow: 'M4 12h16m-6-6 6 6-6 6', back: 'M20 12H4m6-6-6 6 6 6', edit: 'm4 20 4-1L20 7l-4-4L4 15Z', calendar: 'M4 6h16v15H4ZM8 3v6m8-6v6M4 11h16', settings: 'M4 7h16M4 17h16M8 4v6m8 4v6', layout: 'M3 4h18v16H3ZM12 4v16', palette: 'M12 3a9 9 0 1 0 0 18h2a2 2 0 0 0 1-4c-2-2 0-3 2-3h2a2 2 0 0 0 2-2 9 9 0 0 0-9-9ZM7 9h.01M12 7h.01M17 9h.01M7 15h.01', undo: 'M9 5 3 11l6 6M3 11h11a6 6 0 0 1 6 6', redo: 'm15 5 6 6-6 6m6-6H10a6 6 0 0 0-6 6', check: 'm5 12 4 4L19 6', trash: 'M4 7h16M9 7V4h6v3m3 0-1 14H7L6 7M10 11v6m4-6v6', copy: 'M8 8h12v12H8ZM4 16V4h12', chevronLeft: 'm15 5-7 7 7 7', chevronRight: 'm9 5 7 7-7 7', leaf: 'M20 4C8 3 3 8 5 15s14 8 15-11ZM4 21 15 10', user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21v-2a8 8 0 0 1 16 0v2', download: 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5', clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v5l3 2' };
</script>
<template>
  <svg :width="size" :height="size" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path :d="paths[name]??paths.plus"/>
  </svg>
</template>
