<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue';
import type { Subject } from '../../types/planner';
import { formatWorkDuration } from '../../utils/durations';
import AppIcon from '../common/AppIcon.vue';

const props = defineProps<{
    subject: Subject;
    selected: boolean;
    disabled: boolean;
    duration?: number;
}>();
const emit = defineEmits<{ toggle: []; duration: [minutes: number | undefined] }>();
const open = ref(false);
const panelId = useId();
const hours = Array.from({ length: 24 }, (_, index) => index);
const minutes = Array.from({ length: 60 }, (_, index) => index);
const hourPart = computed(() => Math.floor((props.duration ?? 0) / 60));
const minutePart = computed(() => (props.duration ?? 0) % 60);
const durationLabel = computed(() => props.duration === undefined
    ? 'Durée' : `${String(hourPart.value).padStart(2, '0')}:${String(minutePart.value).padStart(2, '0')}`);

function setHours(event: Event) {
    const total = Number((event.target as HTMLSelectElement).value) * 60 + minutePart.value;
    emit('duration', total || undefined);
}
function setMinutes(event: Event) {
    const total = hourPart.value * 60 + Number((event.target as HTMLSelectElement).value);
    emit('duration', total || undefined);
}
watch(() => props.selected, selected => { if (!selected) open.value = false; });
</script>

<template>
  <div class="subject-assignment" :class="{selected}">
    <button type="button" class="subject-selection" :aria-pressed="selected" :disabled="disabled" @click="emit('toggle')">
      <span class="subject-swatch" :style="{background:subject.color}"><AppIcon :name="subject.symbol"/></span>
      <span class="subject-name">{{subject.name}}</span>
      <AppIcon v-if="selected" name="check" :size="16"/>
    </button>
    <Transition name="duration-reveal">
      <button
        v-if="selected"
        type="button"
        class="duration-trigger"
        :aria-label="duration===undefined?`Ajouter une durée pour ${subject.name}`:`Modifier la durée de ${subject.name} : ${formatWorkDuration(duration)}`"
        :aria-expanded="open"
        :aria-controls="open?panelId:undefined"
        @click="open=!open"
      >
        <AppIcon name="clock" :size="14"/>
        {{durationLabel}}
      </button>
    </Transition>
    <div v-if="selected && open" :id="panelId" class="duration-panel" role="group" :aria-label="`Durée travaillée pour ${subject.name}`">
      <p>Durée travaillée <span>(facultative)</span></p>
      <div class="duration-fields">
        <label>
          Heures
          <select :value="hourPart" :aria-label="`Heures travaillées pour ${subject.name}`" @change="setHours">
            <option v-for="hour in hours" :key="hour" :value="hour">{{String(hour).padStart(2,'0')}}</option>
          </select>
        </label>
        <span class="duration-separator" aria-hidden="true">:</span>
        <label>
          Minutes
          <select :value="minutePart" :aria-label="`Minutes travaillées pour ${subject.name}`" @change="setMinutes">
            <option v-for="minute in minutes" :key="minute" :value="minute">{{String(minute).padStart(2,'0')}}</option>
          </select>
        </label>
        <button type="button" class="text-btn duration-clear" :aria-label="`Effacer la durée pour ${subject.name}`" :disabled="duration===undefined" @click="emit('duration',undefined)">Effacer</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.subject-assignment {
  display: grid;
  grid-template-columns: minmax(0,1fr) auto;
  align-items: center;
  min-width: 0;
  border: 1px solid var(--border);
  border-radius: 9px;
}
.subject-assignment.selected {
  background: var(--surface-soft);
  border-color: var(--accent);
}
.subject-selection {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  padding: 9px;
  border-radius: 8px;
  text-align: left;
  font-size: 13px;
}
.subject-name {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}
.subject-selection>.subject-swatch,.subject-selection>svg {
  flex-shrink: 0;
}
.duration-trigger {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-height: 36px;
  margin-right: 8px;
  padding: 6px;
  border: 1px solid var(--border);
  border-radius: 7px;
  background: var(--surface);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.duration-trigger:hover,.duration-trigger[aria-expanded=true] {
  border-color: var(--accent);
}
.duration-panel {
  grid-column: 1 / -1;
  padding: 10px;
  border-top: 1px solid var(--border);
}
.duration-panel p {
  margin-bottom: 8px;
  font-size: 12px;
  font-weight: 650;
}
.duration-panel p span {
  color: var(--muted);
  font-weight: 400;
}
.duration-fields {
  display: flex;
  align-items: flex-end;
  gap: 6px;
}
.duration-fields label {
  flex: 1;
  min-width: 0;
  font-size: 12px;
}
.duration-separator {
  padding-bottom: 10px;
}
.duration-clear {
  min-height: 42px;
  padding: 6px;
  font-size: 12px;
}
.duration-reveal-enter-active {
  transition: transform .18s ease-out,opacity .18s ease-out;
}
.duration-reveal-enter-from {
  transform: translateX(12px);
  opacity: 0;
}
</style>
