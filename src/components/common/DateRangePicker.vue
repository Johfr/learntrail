<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { addDays, dateLabel, keyOf, toDate, today } from '../../utils/dates';
import AppIcon from './AppIcon.vue';
const props = defineProps<{
    start: string;
    end: string;
}>();
const emit = defineEmits<{
    'update:start': [
        value: string
    ];
    'update:end': [
        value: string
    ];
}>();
const open = ref(false), selectingEnd = ref(false), hover = ref(''), month = ref((props.start || today()).slice(0, 7) + '-01');
watch(() => props.start, v => {
    if (v && !open.value)
        month.value = v.slice(0, 7) + '-01';
});
function shift(key: string, n: number) {
    const d = toDate(key);
    d.setUTCMonth(d.getUTCMonth() + n, 1);
    return keyOf(d);
}
const months = computed(() => [month.value, shift(month.value, 1)].map(key => {
    const d = toDate(key);
    const offset = (d.getUTCDay() + 6) % 7;
    const count = toDate(addDays(shift(key, 1), -1)).getUTCDate();
    return { key, label: new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(d), dates: [...Array.from({ length: offset }, () => null), ...Array.from({ length: count }, (_, i) => addDays(key, i))] };
}));
const previewEnd = computed(() => selectingEnd.value ? hover.value : props.end);
function pick(key: string) {
    if (!selectingEnd.value) {
        emit('update:start', key);
        emit('update:end', '');
        selectingEnd.value = true;
        hover.value = '';
    }
    else {
        const start = props.start;
        if (key < start) {
            emit('update:start', key);
            emit('update:end', start);
        }
        else
            emit('update:end', key);
        selectingEnd.value = false;
        hover.value = '';
        open.value = false;
    }
}
function inRange(key: string) {
    if (!props.start || !previewEnd.value)
        return false;
    return key >= (props.start < previewEnd.value ? props.start : previewEnd.value) && key <= (props.start > previewEnd.value ? props.start : previewEnd.value);
}
</script>
<template>
  <div class="range-picker">
    <label>
      Période
    </label>
    <button type="button" class="range-trigger" :aria-expanded="open" @click="open=!open;selectingEnd=false">
      <AppIcon name="calendar"/>
      <span>
        {{start?dateLabel(start):'Date de début'}}
      </span>
      <span class="muted">
        →
      </span>
      <span>
        {{end?dateLabel(end):'Date de fin'}}
      </span>
    </button>
    <div v-if="open" class="calendar-panel" @keydown.esc.stop="open=false">
      <div class="calendar-nav">
        <button type="button" class="icon-btn" aria-label="Mois précédent" @click="month=shift(month,-1)">
          <AppIcon name="chevronLeft"/>
        </button>
        <small>
          {{selectingEnd?'Choisissez la date de fin':'Choisissez la date de début'}}
        </small>
        <button type="button" class="icon-btn" aria-label="Mois suivant" @click="month=shift(month,1)">
          <AppIcon name="chevronRight"/>
        </button>
      </div>
      <div class="calendar-months">
        <section v-for="m in months" :key="m.key">
          <h4>
            {{m.label}}
          </h4>
          <div class="calendar-grid">
            <span v-for="d in ['L','Ma','Me','J','V','S','D']" :key="d" class="calendar-weekday">
              {{d}}
            </span>
            <template v-for="(d,i) in m.dates" :key="i">
              <span v-if="!d"/>
              <button v-else type="button" :aria-label="dateLabel(d)" :aria-pressed="d===start||d===end" :class="{selected:d===start||d===end,inRange:inRange(d)}" @mouseenter="hover=d" @click="pick(d)">
                {{Number(d.slice(-2))}}
              </button>
            </template>
          </div>
        </section>
      </div>
      <div class="date-inputs">
        <label>
          Début
          <input type="date" :value="start" @change="emit('update:start',($event.target as HTMLInputElement).value)"/>
        </label>
        <label>
          Fin
          <input type="date" :value="end" @change="emit('update:end',($event.target as HTMLInputElement).value)"/>
        </label>
        <button type="button" class="btn primary" @click="open=false">
          OK
        </button>
      </div>
    </div>
  </div>
</template>
