<script setup lang="ts">
import type { Project, Week } from '../../types/planner';
import { effectiveSegments } from '../../utils/project';
import { longDate, shortDate, today } from '../../utils/dates';
import AppIcon from '../common/AppIcon.vue';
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
function subject(key: string, index: number) {
    const id = props.project.days[key]?.slots[index];
    return props.project.subjects.find(s => s.id === id);
}
function slotLabel(key: string, index: number) {
    const n = effectiveSegments(props.project, key);
    return n === 1 ? 'Journée' : n === 2 ? ['Matin', 'Après-midi'][index] : ['Matin', 'Après-midi', 'Soir'][index];
}
</script>
<template>
  <article class="week-card">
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
          <div class="slots" :style="{gridTemplateColumns:`repeat(${effectiveSegments(project,key)},minmax(0,1fr))`}">
            <button v-for="n in effectiveSegments(project,key)" :key="n" class="slot" :class="{filled:!!subject(key,n-1),'symbol-only':project.settings.representation==='symbol'}" :style="subject(key,n-1)?{'--subject-color':subject(key,n-1)?.color}:{}" :title="`${longDate(key)} · ${slotLabel(key,n-1)} · ${subject(key,n-1)?.name??'Libre'}`" :aria-label="`${longDate(key)} ${slotLabel(key,n-1)} : ${subject(key,n-1)?.name??'Libre'}`" @click="emit('select',key,n-1)">
              <AppIcon v-if="subject(key,n-1)&&project.settings.representation!=='color'" :name="subject(key,n-1)!.symbol" :size="16"/>
              <span v-else-if="!subject(key,n-1)" class="slot-plus">
                +
              </span>
            </button>
          </div>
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
