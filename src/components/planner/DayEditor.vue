<script setup lang="ts">
import { computed, nextTick, reactive, ref } from 'vue';
import type { Day, ProjectSettings, Segments, Subject } from '../../types/planner';
import { blankDay, clone, daySlotLabel, MAX_SUBJECTS_PER_SLOT } from '../../utils/project';
import { longDate } from '../../utils/dates';
import { pruneDayDurations, setWorkDuration } from '../../utils/durations';
import AppIcon from '../common/AppIcon.vue';
import ModalDialog from '../common/ModalDialog.vue';
import SubjectAssignment from './SubjectAssignment.vue';

const props = withDefaults(defineProps<{
    date: string;
    day?: Day;
    subjects: Subject[];
    settings: ProjectSettings;
    initialSlot?: number;
}>(), { initialSlot: 0 });
const emit = defineEmits<{ save: [day: Day]; cancel: [] }>();

// Only this temporary day is edited. Nothing is persisted before a global save.
const initial = clone(props.day ?? blankDay());
const draft = reactive(clone(initial));
const signature = (day: Day) => JSON.stringify([
    day.segments ?? null, day.slots,
    day.slots.map((slot, index) => slot.map(id => day.durations?.[index][id] ?? null)),
]);
const modified = computed(() => signature(draft) !== signature(initial));
const segments = computed(() => draft.segments ?? props.settings.segments);
const activeSlot = ref(Math.min(props.initialSlot, segments.value - 1));
const selected = computed(() => draft.slots[activeSlot.value]);
const selectionFull = computed(() => selected.value.length >= MAX_SUBJECTS_PER_SLOT);
const confirmClose = ref(false);
const counts: Segments[] = [1, 2, 3];

function setSegments(count: Segments | undefined) {
    if (count === undefined) delete draft.segments;
    else draft.segments = count;
    activeSlot.value = Math.min(activeSlot.value, segments.value - 1);
}
function toggleSubject(id: string) {
    const index = selected.value.indexOf(id);
    if (index >= 0) {
        selected.value.splice(index, 1);
        pruneDayDurations(draft);
    }
    else if (!selectionFull.value) selected.value.push(id);
}
function clearSlot() {
    draft.slots[activeSlot.value] = [];
    pruneDayDurations(draft);
}
function save() {
    if (modified.value) emit('save', clone(draft));
}
function requestClose(reason: 'button' | 'overlay' | 'escape') {
    if (reason !== 'overlay' || !modified.value) {
        emit('cancel');
        return;
    }
    confirmClose.value = true;
}
async function discardAndClose() {
    // Close the alert first to restore focus through both dialogs in order.
    confirmClose.value = false;
    await nextTick();
    emit('cancel');
}
</script>

<template>
  <ModalDialog
    :title="longDate(date)"
    subtitle="Format et apprentissages de cette journée"
    fixed-content
    @close="requestClose"
  >
    <form class="day-editor" @submit.prevent="save">
      <div class="day-editor-fields stack">
        <fieldset class="day-format">
          <legend>Zones de la journée</legend>
          <div class="day-format-options">
            <button v-for="n in counts" :key="n" type="button" class="day-format-choice" :aria-pressed="n===segments" @click="setSegments(n)">
              <span class="day-format-label">
                {{n}} {{n===1?'zone':'zones'}}
                <AppIcon v-if="n===segments" name="check" :size="12"/>
              </span>
              <span class="day-format-preview" :style="{gridTemplateColumns:`repeat(${n},minmax(0,1fr))`}" aria-hidden="true">
                <span v-for="column in n" :key="column"/>
              </span>
            </button>
          </div>
          <button type="button" class="text-btn" @click="setSegments(undefined)">
            Reprendre le format général ({{settings.segments}})
          </button>
        </fieldset>

        <div class="segmented" role="group" aria-label="Moment à modifier">
          <button v-for="n in segments" :key="n" type="button" :class="{active:activeSlot===n-1}" :aria-pressed="activeSlot===n-1" @click="activeSlot=n-1">
            {{daySlotLabel(segments,n-1)}}
          </button>
        </div>

        <section aria-labelledby="day-subjects-title">
          <div class="day-subjects-heading">
            <h3 id="day-subjects-title">Matières · {{daySlotLabel(segments,activeSlot)}}</h3>
            <span class="day-selection-count" role="status">{{selected.length}}/{{MAX_SUBJECTS_PER_SLOT}} matières</span>
          </div>
          <p v-if="selectionFull" class="day-selection-help">Limite atteinte. Désélectionnez une matière pour en choisir une autre.</p>
          <div class="assignment-list">
            <button type="button" :class="{selected:!selected.length}" :aria-pressed="!selected.length" @click="clearSlot">
              <span class="subject-swatch blank-swatch"><AppIcon name="cross"/></span>
              Aucun
              <AppIcon v-if="!selected.length" name="check" class="assignment-check"/>
            </button>
            <SubjectAssignment
              v-for="subject in subjects"
              :key="`${activeSlot}-${subject.id}`"
              :subject="subject"
              :selected="selected.includes(subject.id)"
              :disabled="selectionFull && !selected.includes(subject.id)"
              :duration="draft.durations?.[activeSlot][subject.id]"
              @toggle="toggleSubject(subject.id)"
              @duration="setWorkDuration(draft,activeSlot,subject.id,$event)"
            />
          </div>
          <button type="button" class="text-btn day-clear" :disabled="!selected.length" @click="clearSlot">Effacer cette zone</button>
        </section>
      </div>
      <footer class="day-editor-actions">
        <button type="button" class="btn subtle" @click="emit('cancel')">Annuler</button>
        <button type="submit" class="btn primary" :disabled="!modified">Valider</button>
      </footer>
    </form>
  </ModalDialog>
  <ModalDialog
    v-if="confirmClose"
    title="Fermer sans enregistrer ?"
    subtitle="Les modifications de cette journée seront perdues si vous fermez sans enregistrer."
    alert
    @close="confirmClose=false"
  >
    <div class="day-editor-actions">
      <button type="button" class="btn primary" autofocus @click="confirmClose=false">Revenir à la journée</button>
      <button type="button" class="btn subtle" @click="discardAndClose">Fermer sans enregistrer</button>
    </div>
  </ModalDialog>
</template>

<style scoped>
.day-editor {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
}
.day-editor-fields {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 3px;
}
.day-format {
  border: 0;
  padding: 0;
  margin: 0;
  min-width: 0;
}
.day-format legend {
  margin-bottom: 7px;
  font-size: 13px;
  font-weight: 650;
}
.day-format .text-btn {
  white-space: normal;
  text-align: left;
}
.day-format-options {
  display: grid;
  grid-template-columns: repeat(3,minmax(0,1fr));
  gap: 8px;
}
.day-format-choice {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
  padding: 6px;
  border: 2px solid var(--border);
  border-radius: 10px;
  background: var(--surface);
}
.day-format-choice[aria-pressed=true] {
  border-color: var(--accent);
}
.day-format-label {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  width: 100%;
  font-size: 12px;
  font-weight: 650;
  white-space: nowrap;
}
.day-format-label svg {
  flex-shrink: 0;
}
.day-format-preview {
  display: grid;
  gap: 3px;
  width: 100%;
  height: 44px;
  padding: 3px;
  border: 1px solid var(--border);
  border-radius: 5px;
}
.day-format-preview>span {
  border: 1px solid var(--border);
  border-radius: 2px;
  background: var(--surface-soft);
}
.day-subjects-heading {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  margin-bottom: 8px;
}
.day-subjects-heading h3 {
  font-size: 14px;
}
.day-selection-count,.day-selection-help {
  color: var(--muted);
  font-size: 12px;
}
.day-selection-help {
  margin-bottom: 8px;
}
.day-clear {
  margin-top: 8px;
}
.day-editor-actions {
  display: flex;
  flex-shrink: 0;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
  padding-top: 14px;
  border-top: 1px solid var(--border);
}
.day-editor-actions .btn {
  flex: 1;
  white-space: normal;
}
</style>
