<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import type { Subject } from '../../types/planner';
import AppIcon from '../common/AppIcon.vue';
import ActionTooltip from '../common/ActionTooltip.vue';

const props = defineProps<{ subjects: Subject[]; title: string }>();
const emit = defineEmits<{
    add: [];
    edit: [subject: Subject];
    reorder: [subjectIds: string[]];
    remove: [subjectIds: string[]];
    rename: [title: string];
}>();

const legend = ref<HTMLElement>();
const mode = ref<'view' | 'reorder' | 'delete'>('view');
const isReordering = computed(() => mode.value === 'reorder');
const isDeleting = computed(() => mode.value === 'delete');
const selectedSubjectIds = ref<string[]>([]);
const deleteTrigger = ref<HTMLButtonElement>();
const addTrigger = ref<HTMLButtonElement>();
const titleTrigger = ref<HTMLButtonElement>();
const titleInput = ref<HTMLInputElement>();
const editingTitle = ref(false);
const draftTitle = ref(props.title);
const draftSubjects = ref<Subject[]>([]);
const displayedSubjects = computed(() => isReordering.value ? draftSubjects.value : props.subjects);
const draggedId = ref<string | null>(null);
const dropTarget = ref<{ id: string; after: boolean } | null>(null);
const announcement = ref('');

function clearDrag() {
    draggedId.value = null;
    dropTarget.value = null;
}

async function editTitle() {
    draftTitle.value = props.title;
    editingTitle.value = true;
    await nextTick();
    titleInput.value?.focus();
    titleInput.value?.select();
}

async function closeTitleEditor(save = false) {
    if (save && !draftTitle.value.trim()) return;
    if (save) emit('rename', draftTitle.value.trim());
    editingTitle.value = false;
    await nextTick();
    titleTrigger.value?.focus();
}

function startDeleting() {
    selectedSubjectIds.value = [];
    mode.value = 'delete';
    nextTick(() => legend.value?.querySelector<HTMLInputElement>('input[type=checkbox]')?.focus());
}

function finishDeleting() {
    mode.value = 'view';
    selectedSubjectIds.value = [];
    nextTick(() => {
        if (deleteTrigger.value && !deleteTrigger.value.disabled) deleteTrigger.value.focus();
        else addTrigger.value?.focus();
    });
}

function toggleReordering() {
    if (isReordering.value) {
        emit('reorder', draftSubjects.value.map(subject => subject.id));
        mode.value = 'view';
        clearDrag();
        announcement.value = 'Ordre des matières appliqué.';
    } else {
        draftSubjects.value = [...props.subjects];
        mode.value = 'reorder';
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
        if (isDeleting.value) finishDeleting();
        else mode.value = 'view';
        clearDrag();
    }
});
watch(() => props.title, title => { draftTitle.value = title; });
</script>

<template>
  <div class="legend-header">
    <div>
      <span class="eyebrow">TES REPÈRES</span>
      <form v-if="editingTitle" class="legend-title-form" aria-label="Modifier le titre de la liste" @submit.prevent="closeTitleEditor(true)" @keydown.esc.stop.prevent="closeTitleEditor()">
        <input ref="titleInput" v-model="draftTitle" aria-label="Titre de la liste" required/>
        <button type="submit" class="btn primary small" :disabled="!draftTitle.trim()">Valider</button>
        <button type="button" class="btn subtle small" @click="closeTitleEditor()">Annuler</button>
      </form>
      <div v-else class="legend-title">
        <h2>{{title}}</h2>
        <ActionTooltip v-slot="{id}" text="Modifier le titre de cette liste">
          <button ref="titleTrigger" type="button" class="icon-btn" aria-label="Modifier le titre de la liste" :aria-describedby="id" :disabled="mode!=='view'" @click="editTitle">
            <AppIcon name="edit" :size="16"/>
          </button>
        </ActionTooltip>
      </div>
    </div>
    <div class="legend-actions">
      <template v-if="isDeleting">
        <button type="button" class="btn subtle small" @click="finishDeleting">Annuler</button>
        <button type="button" class="btn danger small" :disabled="!selectedSubjectIds.length" @click="emit('remove',[...selectedSubjectIds])">
          <AppIcon name="trash" :size="16"/>
          Supprimer ({{selectedSubjectIds.length}})
        </button>
      </template>
      <template v-else>
        <ActionTooltip v-slot="{id}" :text="isReordering?'Enregistrer l’ordre de la liste':'Modifier l’ordre par glisser-déposer ou au clavier'">
          <button
            type="button"
            class="btn small"
            :class="isReordering?'primary':'subtle'"
            :aria-pressed="isReordering"
            :aria-describedby="id"
            :disabled="editingTitle||(!isReordering&&subjects.length<2)"
            @click="toggleReordering"
          >
            <AppIcon v-if="isReordering" name="check" :size="16"/>
            {{isReordering?'Valider':'Réorganiser'}}
          </button>
        </ActionTooltip>
        <ActionTooltip v-slot="{id}" text="Ajouter une matière à cette liste">
          <button ref="addTrigger" type="button" class="btn subtle small" :aria-describedby="id" :disabled="isReordering||editingTitle" @click="emit('add')">
            <AppIcon name="plus" :size="16"/>
            Ajouter
          </button>
        </ActionTooltip>
        <ActionTooltip v-slot="{id}" text="Sélectionner plusieurs matières à supprimer">
          <button ref="deleteTrigger" type="button" class="btn subtle small" aria-label="Supprimer plusieurs matières" :aria-describedby="id" :disabled="isReordering||editingTitle||!subjects.length" @click="startDeleting">
            <AppIcon name="trash" :size="16"/>
            Supprimer
          </button>
        </ActionTooltip>
      </template>
    </div>
  </div>
  <p v-if="isReordering" id="subject-reorder-help" class="reorder-help muted">
    Glisse les matières pour les réordonner, puis valide. Au clavier : Tab pour choisir une matière, les flèches pour la déplacer, Début ou Fin pour la placer aux extrémités.
  </p>
  <p v-if="isDeleting" id="subject-delete-help" class="reorder-help muted">
    Coche les matières à supprimer, puis confirme. Leurs attributions et leurs durées seront également supprimées.
  </p>
  <div ref="legend" class="legend" role="group" :aria-label="isDeleting?'Sélection des matières à supprimer':title" :class="{reordering:isReordering,dragging:draggedId!==null}">
    <template v-for="(subject,index) in displayedSubjects" :key="subject.id">
      <label v-if="isDeleting" class="legend-item selectable" :class="{selected:selectedSubjectIds.includes(subject.id)}">
        <input v-model="selectedSubjectIds" type="checkbox" :value="subject.id" :aria-label="`Supprimer ${subject.name}`" aria-describedby="subject-delete-help"/>
        <span class="subject-swatch" :style="{background:subject.color}"><AppIcon :name="subject.symbol" :size="17"/></span>
        {{subject.name}}
      </label>
      <button
        v-else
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
    </template>
    <span v-if="!subjects.length" class="muted">Ajoute ta première matière.</span>
  </div>
  <span class="reorder-announcement" role="status" aria-live="polite" aria-atomic="true">{{isDeleting?`${selectedSubjectIds.length} matières sélectionnées.`:announcement}}</span>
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
.legend-title,.legend-title-form {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.legend-header > div:first-child { min-width: 0; }
.legend-title h2 { overflow-wrap: anywhere; }
.legend-title-form input {
  width: min(280px,100%);
  min-width: 0;
  padding: 8px;
  border: 1px solid var(--border);
  border-radius: 9px;
  background: var(--bg);
  color: var(--ink);
}
.legend-item.selectable { cursor: pointer; margin: 0; }
.legend-item.selectable input { width: 17px; height: 17px; flex-shrink: 0; accent-color: var(--accent); }
.legend-item.selectable.selected { border-color: var(--accent); background: var(--surface-soft); }
.legend-item.selectable:focus-within { outline: 2px solid var(--accent); outline-offset: 3px; }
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
