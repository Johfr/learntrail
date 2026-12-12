<script setup lang="ts">
import { computed } from 'vue';
import type { Project, Week } from '../../types/planner';
import { effectiveSegments } from '../../utils/project';
import { longDate, shortDate, today } from '../../utils/dates';
import DaySlots from './DaySlots.vue';
const props = defineProps<{
    week: Week;
    project: Project;
}>();
const emit = defineEmits<{
    select: [
        key: string,
        index: number
    ];
    day: [
        key: string
    ];
}>();
// Every day in a week shares the height needed for its busiest visible moment.
const maxRows = computed(() => Math.max(1, ...props.week.dates.flatMap(key => key
    ? props.project.days[key]?.slots.slice(0, effectiveSegments(props.project, key)).map(slot => slot.length) ?? [] : [])));
</script>
<template>
  <article class="week-card" :style="{'--slot-min-height':`${maxRows*18}px`}">
    <header class="week-heading">
      <span class="week-number">
        S{{String(week.number).padStart(2,'0')}}
      </span>
      <span>
        {{shortDate(week.dates.find(d=>d!==null)!)}} — {{shortDate([...week.dates].reverse().find(d=>d!==null)!)}}
      </span>
    </header>
    <div class="week-grid">
      <div v-for="(key,i) in week.dates" :key="i" class="day" :class="{empty:!key,current:key===today()}">
        <template v-if="key">
          <button class="day-heading" :aria-label="'Configurer '+longDate(key)" @click="emit('day',key)">
            <span>
              {{['L','Ma','Me','J','V','S','D'][i]}}
            </span>
            <strong>
              {{Number(key.slice(-2))}}
            </strong>
            <span v-if="project.days[key]?.segments" class="override-dot" title="Format personnalisé"/>
          </button>
          <DaySlots :day="project.days[key]" :segments="effectiveSegments(project,key)" :subjects="project.subjects" :representation="project.settings.representation" :date-label="longDate(key)" @select="emit('select',key,$event)"/>
        </template>
        <template v-else>
          <div class="day-heading">
            <span>
              {{['L','Ma','Me','J','V','S','D'][i]}}
            </span>
          </div>
          <div class="empty-space"/>
        </template>
      </div>
    </div>
  </article>
</template>
