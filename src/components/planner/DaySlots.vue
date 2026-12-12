<script setup lang="ts">
import { computed } from 'vue';
import type { Day, ProjectSettings, Segments, Subject } from '../../types/planner';
import { daySlotLabel } from '../../utils/project';
import AppIcon from '../common/AppIcon.vue';

const props = withDefaults(defineProps<{
    day?: Day;
    segments: Segments;
    subjects: Subject[];
    representation: ProjectSettings['representation'];
    dateLabel?: string;
}>(), { dateLabel: '' });
const emit = defineEmits<{ select: [index: number] }>();
const subjectsById = computed(() => new Map(props.subjects.map(subject => [subject.id, subject])));
const slots = computed(() => Array.from({ length: props.segments }, (_, index) => {
    const assigned = (props.day?.slots[index] ?? [])
        .map(id => subjectsById.value.get(id)).filter((subject): subject is Subject => !!subject);
    return {
        subjects: assigned,
        label: [props.dateLabel, daySlotLabel(props.segments, index), assigned.map(subject => subject.name).join(', ') || 'Libre']
            .filter(Boolean).join(' · '),
    };
}));
const rows = computed(() => Math.max(1, ...slots.value.map(slot => slot.subjects.length)));
</script>

<template>
  <div class="slots interactive" :style="{gridTemplateColumns:`repeat(${segments},minmax(0,1fr))`,'--slot-rows':rows}">
    <button
      v-for="(slot,index) in slots"
      :key="index"
      class="slot"
      type="button"
      :style="{gridTemplateRows:`repeat(${Math.max(1,slot.subjects.length)},minmax(0,1fr))`}"
      :title="slot.label"
      :aria-label="slot.label"
      @click="emit('select',index)"
    >
      <span
        v-for="subject in slot.subjects"
        :key="subject.id"
        class="slot-subject filled"
        :class="{'symbol-only':representation==='symbol'}"
        :style="{'--subject-color':subject.color}"
        :title="subject.name"
      >
        <AppIcon v-if="representation!=='color'" :name="subject.symbol" :size="16"/>
      </span>
      <span v-if="!slot.subjects.length" class="slot-plus" aria-hidden="true">+</span>
    </button>
  </div>
</template>

<style scoped>
.slot {
  container-type: inline-size;
}
@container (max-width:14px) {
  .slot-subject:not(.symbol-only) svg {
    display: none;
  }
}
</style>
