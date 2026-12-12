<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import type { Subject } from '../../types/planner';
import AppIcon from '../common/AppIcon.vue';

const props = defineProps<{ subjects: Subject[] }>();
const emit = defineEmits<{
    add: [];
    edit: [subject: Subject];
    reorder: [subjectIds: string[]];
}>();

const legend = ref<HTMLElement>();
const isReordering = ref(false);
const draftSubjects = ref<Subject[]>([]);
const displayedSubjects = computed(() => isReordering.value ? draftSubjects.value : props.subjects);
const draggedId = ref<string | null>(null);
const dropTarget = ref<{ id: string; after: boolean } | null>(null);
const announcement = ref('');

function clearDrag() {
    draggedId.value = null;
    dropTarget.value = null;
}

function toggleReordering() {
    if (isReordering.value) {
        emit('reorder', draftSubjects.value.map(subject => subject.id));
        isReordering.value = false;
        clearDrag();
        announcement.value = 'Ordre des matières appliqué.';
    } else {
        draftSubjects.value = [...props.subjects];
        isReordering.value = true;
        announcement.value = '';
    }
}

function moveSubject(subjectId: string, position: number) {
    const from = draftSubjects.value.findIndex(subject => subject.id === subjectId);
    if (from < 0 || from === position || position < 0 || position >= draftSubjects.value.length) return;
    const next = [...draftSubjects.value];
    const [subject] = next.splice(from, 1);
    next.splice(position, 0, subject);
    draftSubjects.value = next;
    announcement.value = `${subject.name}, position ${position + 1} sur ${next.length}.`;
    nextTick(() => {
        const buttons = legend.value?.querySelectorAll<HTMLButtonElement>('[data-subject-id]');
        Array.from(buttons ?? []).find(button => button.dataset.subjectId === subjectId)?.focus();
    });
}

function startDrag(event: DragEvent, subjectId: string) {
    if (!isReordering.value || !event.dataTransfer) {
        event.preventDefault();
        return;
    }
    draggedId.value = subjectId;
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', subjectId);
}

function dragOver(event: DragEvent, subjectId: string) {
    if (!isReordering.value || !draggedId.value) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
    if (subjectId === draggedId.value) {
        dropTarget.value = null;
        return;
    }
    const bounds = (event.currentTarget as HTMLElement).getBoundingClientRect();
    dropTarget.value = { id: subjectId, after: event.clientX > bounds.left + bounds.width / 2 };
}

function drop(event: DragEvent) {
    event.preventDefault();
    if (isReordering.value && draggedId.value && dropTarget.value) {
        const from = draftSubjects.value.findIndex(subject => subject.id === draggedId.value);
        const target = draftSubjects.value.findIndex(subject => subject.id === dropTarget.value?.id);
        const insertion = target + (dropTarget.value.after ? 1 : 0);
        moveSubject(draggedId.value, insertion - (from < insertion ? 1 : 0));
    }
    clearDrag();
}

function moveWithKeyboard(event: KeyboardEvent, subjectId: string) {
    if (!isReordering.value || event.altKey || event.ctrlKey || event.metaKey) return;
    const current = draftSubjects.value.findIndex(subject => subject.id === subjectId);
    const positions: Record<string, number> = {
        ArrowLeft: current - 1,
        ArrowUp: current - 1,
        ArrowRight: current + 1,
        ArrowDown: current + 1,
        Home: 0,
        End: draftSubjects.value.length - 1,
    };
    const position = positions[event.key];
    if (position === undefined) return;
    event.preventDefault();
    moveSubject(subjectId, position);
}

// A changed subject list or an external undo must not leave a stale draft active.
watch(() => props.subjects.map(subject => subject.id), (ids, previous) => {
    if (ids.length !== previous.length || ids.some((id, index) => id !== previous[index])) {
        isReordering.value = false;
        clearDrag();
    }
});
</script>

<template>
  <div class="legend-header">
    <div>
      <span class="eyebrow">TES REPÈRES</span>
      <h2>Les matières</h2>
    </div>
    <div class="legend-actions">
      <button
        type="button"
        class="btn small"
        :class="isReordering?'primary':'subtle'"
        :aria-pressed="isReordering"
        :disabled="!isReordering&&subjects.length<2"
        @click="toggleReordering"
      >
        <AppIcon v-if="isReordering" name="check" :size="16"/>
        {{isReordering?'Valider':'Réorganiser'}}
      </button>
      <button type="button" class="btn subtle small" :disabled="isReordering" @click="emit('add')">
        <AppIcon name="plus" :size="16"/>
        Ajouter
      </button>
    </div>
  </div>
  <p v-if="isReordering" id="subject-reorder-help" class="reorder-help muted">
    Glisse les matières pour les réordonner, puis valide. Au clavier : Tab pour choisir une matière, les flèches pour la déplacer, Début ou Fin pour la placer aux extrémités.
  </p>
  <div ref="legend" class="legend" :class="{reordering:isReordering,dragging:draggedId!==null}">
    <button
      v-for="(subject,index) in displayedSubjects"
      :key="subject.id"
      type="button"
      class="legend-item"
      :class="{
        dragged:subject.id===draggedId,
        'drop-before':dropTarget?.id===subject.id&&!dropTarget.after,
        'drop-after':dropTarget?.id===subject.id&&dropTarget.after,
      }"
      :data-subject-id="subject.id"
      :draggable="isReordering"
      :aria-label="isReordering?`${subject.name}, position ${index+1} sur ${displayedSubjects.length}`:undefined"
      :aria-describedby="isReordering?'subject-reorder-help':undefined"
      @click="!isReordering&&emit('edit',subject)"
      @dragstart="startDrag($event,subject.id)"
      @dragover="dragOver($event,subject.id)"
      @drop="drop"
      @dragend="clearDrag"
      @keydown="moveWithKeyboard($event,subject.id)"
    >
      <span class="subject-swatch" :style="{background:subject.color}">
        <AppIcon :name="subject.symbol" :size="17"/>
      </span>
      {{subject.name}}
      <AppIcon v-if="!isReordering" name="edit" :size="13" class="legend-edit"/>
    </button>
    <span v-if="!subjects.length" class="muted">Ajoute ta première matière.</span>
  </div>
  <span class="reorder-announcement" role="status" aria-live="polite" aria-atomic="true">{{announcement}}</span>
</template>

<style scoped>
.legend-header {
  gap: 12px;
  flex-wrap: wrap;
}
.legend-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.reorder-help {
  margin-top: 10px;
  font-size: 12px;
}
.legend.reordering .legend-item {
  cursor: grab;
  user-select: none;
  transition: transform .15s, background .15s;
}
.legend.reordering .legend-item:hover,
.legend.reordering .legend-item:focus-visible {
  transform: rotate(-2deg);
}
.legend.dragging,
.legend.dragging .legend-item {
  cursor: grabbing;
}
.legend-item.dragged {
  opacity: .5;
}
.legend-item.drop-before {
  box-shadow: inset 3px 0 var(--accent);
}
.legend-item.drop-after {
  box-shadow: inset -3px 0 var(--accent);
}
.reorder-announcement {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
@media (prefers-reduced-motion: reduce) {
  .legend.reordering .legend-item {
    transition: none;
  }
  .legend.reordering .legend-item:hover,
  .legend.reordering .legend-item:focus-visible {
    transform: none;
  }
}
</style>
