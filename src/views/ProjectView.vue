<script setup lang="ts">
import { computed, nextTick, ref, watch, onMounted, onBeforeUnmount } from 'vue';
import { useRouter } from 'vue-router';
import { useWorkspaceStore } from '../stores/workspace';
import { arrangeWeeks, dateLabel, daysBetween, weeksFor } from '../utils/dates';
import { progress } from '../utils/project';
import { formatWorkDuration, workedTimeBySubject } from '../utils/durations';
import { afterNextPaint } from '../utils/rendering';
import type { Day, ProjectDraft, ProjectSettings, Subject, ThemeKey } from '../types/planner';
import AppIcon from '../components/common/AppIcon.vue';
import ModalDialog from '../components/common/ModalDialog.vue';
import WeekCard from '../components/planner/WeekCard.vue';
import DayEditor from '../components/planner/DayEditor.vue';
import ProjectForm from '../components/planner/ProjectForm.vue';
import SubjectEditor from '../components/planner/SubjectEditor.vue';
import SubjectLegend from '../components/planner/SubjectLegend.vue';
import SettingsPanel from '../components/planner/SettingsPanel.vue';
import ThemeScene from '../components/visual/ThemeScene.vue';
import Mascot from '../components/visual/Mascot.vue';
const props = defineProps<{
    id: string;
}>(), store = useWorkspaceStore(), router = useRouter();
const project = computed(() => store.getProject(props.id));
const weeks = computed(() => project.value ? weeksFor(project.value.start, project.value.end) : []);
const metrics = computed(() => project.value ? progress(project.value) : { filled: 0, total: 0, days: 0 });
const workedTime = computed(() => project.value ? workedTimeBySubject(project.value) : []);
const percent = computed(() => metrics.value.total ? Math.round(metrics.value.filled / metrics.value.total * 100) : 0);
const width = ref(window.innerWidth);
function resize() {
    width.value = window.innerWidth;
}
const isDesktop = computed(() => width.value >= 1160);
const columns = computed(() => {
    if (width.value < 760) return 1;
    if (!isDesktop.value) return 2;
    return project.value?.settings.columns ?? 2;
});
const generalSettingsTrigger = ref<HTMLButtonElement>();
function setGeneralSettingsTrigger(element: unknown) {
    generalSettingsTrigger.value = element instanceof HTMLButtonElement ? element : undefined;
}
const arranged = computed(() => arrangeWeeks(weeks.value, columns.value, project.value?.settings.order ?? 'column'));
const dialog = ref<'edit' | 'general' | 'layout' | 'appearance' | 'switch' | 'subject' | 'day' | 'delete' | null>(null);
const applyingAppearance = ref(false);
const appearanceError = ref('');
const pendingSettings = ref<ProjectSettings>();
const preparationId = ref(0);
let applicationController: AbortController | undefined;
const activeSubject = ref<Subject>();
const hoveredAction = ref<'duplicate' | 'delete' | null>(null);
const focusedAction = ref<'duplicate' | 'delete' | null>(null);
const tooltipsDismissed = ref(false);
const activeTooltip = computed(() => tooltipsDismissed.value ? null : hoveredAction.value ?? focusedAction.value);
const activeDay = ref(''), activeSlot = ref(0);
const hist = computed(() => store.history[props.id]);
const appearance = computed(() => pendingSettings.value?.appearance ?? project.value?.settings.appearance);
const boardSections = computed(() => appearance.value?.toolbarPosition === 'below'
    ? ['subjects', 'settings']
    : ['settings', 'subjects']);
const boardStyle = computed(() => {
    const a = appearance.value;
    return { '--week-cols': String(columns.value), ...(a?.border ? { '--board-border': a.border } : {}), ...(a?.background ? { '--board-custom': a.background } : {}), ...(a?.background ? { '--board-custom-ink': contrast(a.background) } : {}) };
});
function contrast(hex: string) {
    const rgb = hex.match(/[a-f\d]{2}/gi)?.map(x => parseInt(x, 16) / 255) ?? [1, 1, 1];
    return (rgb[0] * .299 + rgb[1] * .587 + rgb[2] * .114) > .52 ? '#24332e' : '#f6f7f1';
}
function close() {
    if (applyingAppearance.value) return;
    appearanceError.value = '';
    dialog.value = null;
}
function subjectEditor(s?: Subject) {
    activeSubject.value = s;
    dialog.value = 'subject';
}
function openDay(key: string, index?: number) {
    activeDay.value = key;
    activeSlot.value = index ?? 0;
    dialog.value = 'day';
}
function saveProject(d: ProjectDraft) {
    store.editProject(props.id, d);
    close();
}
async function saveSettings(s: ProjectSettings) {
    if (applyingAppearance.value) return;
    if (dialog.value !== 'appearance') {
        store.commit(props.id, p => { p.settings = s; });
        close();
        return;
    }
    applyingAppearance.value = true;
    appearanceError.value = '';
    applicationController = new AbortController();
    const { signal } = applicationController;
    try {
        await nextTick();
        await afterNextPaint(signal); // Show the loader before any theme preparation starts.
        signal.throwIfAborted();
        pendingSettings.value = s;
        preparationId.value++;
    } catch {
        if (!signal.aborted) appearanceFailed();
    }
}
function appearanceReady(theme: ThemeKey, id: number) {
    if (!applyingAppearance.value || id !== preparationId.value || pendingSettings.value?.appearance.theme !== theme) return;
    try {
        const settings = pendingSettings.value;
        store.commit(props.id, p => { p.settings = settings; });
        pendingSettings.value = undefined;
        applyingAppearance.value = false;
        applicationController = undefined;
        close();
    } catch {
        appearanceFailed();
    }
}
function appearanceFailed() {
    applicationController?.abort();
    applicationController = undefined;
    pendingSettings.value = undefined;
    applyingAppearance.value = false;
    appearanceError.value = 'Impossible d’appliquer le thème. Réessayez.';
}
function themeFailed(theme: ThemeKey, id: number) {
    if (applyingAppearance.value && id === preparationId.value && pendingSettings.value?.appearance.theme === theme) appearanceFailed();
}
function saveSubject(s: Subject) {
    store.saveSubject(props.id, s);
    close();
}
function removeSubject(id: string) {
    if (window.confirm('Supprimer cette matière et toutes ses attributions ?')) {
        store.removeSubject(props.id, id);
        close();
    }
}
function removeSubjects(subjectIds: string[]) {
    if (!subjectIds.length) return;
    if (window.confirm(`Supprimer les ${subjectIds.length} matières sélectionnées, leurs attributions et leurs durées ?`)) {
        store.removeSubjects(props.id, subjectIds);
    }
}
function saveDay(day: Day) {
    store.saveDay(props.id, activeDay.value, day);
    close();
}
function duplicate() {
    const id = store.duplicateProject(props.id);
    if (id)
        router.push({ name: 'project', params: { id } });
}
function keyboard(e: KeyboardEvent) {
    if (e.key === 'Escape') {
        tooltipsDismissed.value = true;
        return;
    }
    if (dialog.value || !(e.ctrlKey || e.metaKey) || e.altKey || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || (e.target instanceof HTMLElement && e.target.isContentEditable))
        return;
    if (e.key.toLowerCase() === 'z' || e.key.toLowerCase() === 'y') {
        e.preventDefault();
        store.travel(props.id, e.shiftKey || e.key.toLowerCase() === 'y' ? 'redo' : 'undo');
    }
}
onMounted(() => {
    window.addEventListener('resize', resize);
    window.addEventListener('keydown', keyboard);
});
onBeforeUnmount(() => {
    applicationController?.abort();
    window.removeEventListener('resize', resize);
    window.removeEventListener('keydown', keyboard);
});
watch(isDesktop, desktop => {
    if (!desktop && dialog.value === 'layout') {
        close();
        nextTick(() => generalSettingsTrigger.value?.focus());
    }
});
watch(() => props.id, () => {
    applicationController?.abort();
    applicationController = undefined;
    pendingSettings.value = undefined;
    applyingAppearance.value = false;
    close();
});
</script>
<template>
  <main v-if="project&&appearance" class="project-page" :class="['theme-'+appearance.theme,'font-'+appearance.font]" :style="boardStyle">
    <ThemeScene :theme="appearance.theme" :paused="dialog!==null" :preparation-id="preparationId" @ready="appearanceReady" @error="themeFailed"/>
    <div class="shell project-shell">
      <div class="project-topline">
        <button class="btn subtle" @click="dialog='switch'">
          <AppIcon name="menu"/>
          Mes tableaux
        </button>
        <div class="saved-status" :class="{unsaved:!store.saved}">
          <span class="status-dot"/>
          {{store.saved?'Sauvegardé sur cet appareil':'Non sauvegardé'}}
        </div>
      </div>
      <section class="project-heading" :class="{'has-worked-time':workedTime.length>0}">
        <div class="project-heading-main">
          <span class="eyebrow">
            MON PARCOURS D’APPRENTISSAGE
          </span>
          <button class="title-edit" @click="dialog='edit'">
            <h1>
              {{project.title}}
            </h1>
            <AppIcon name="edit"/>
          </button>
          <button class="date-edit" @click="dialog='edit'">
            <AppIcon name="calendar" :size="18"/>
            {{dateLabel(project.start)}} – {{dateLabel(project.end)}}
            <AppIcon name="edit" :size="15"/>
          </button>
          <div class="stats">
            <button class="stat" @click="dialog='edit'">
              <strong>
                {{weeks.length}}
              </strong>
              <span>
                semaines
              </span>
            </button>
            <button class="stat" @click="dialog='edit'">
              <strong>
                {{daysBetween(project.start,project.end)}}
              </strong>
              <span>
                jours
              </span>
            </button>
            <div class="stat">
              <strong>
                {{metrics.days}}
              </strong>
              <span>
                jours actifs
              </span>
            </div>
          </div>
        </div>
        <div class="project-companion">
          <Mascot :kind="appearance.mascot" :paused="dialog!==null"/>
          <div class="project-progress">
            <span>
              Ton parcours
              <strong>
                {{percent}} %
              </strong>
            </span>
            <progress :value="percent" max="100"/>
            <small>
              {{metrics.filled}} / {{metrics.total}} moments complétés
            </small>
            <ul v-if="workedTime.length" class="worked-time-list" aria-label="Temps travaillé par matière">
              <li v-for="total in workedTime" :key="total.subject.id">
                {{total.subject.name}} : <strong>{{formatWorkDuration(total.minutes)}}</strong>
              </li>
            </ul>
          </div>
        </div>
      </section>
      <section class="board-controls" :class="{'toolbar-below':appearance.toolbarPosition==='below'}">
        <template v-for="section in boardSections" :key="section">
          <div v-if="section==='settings'" class="board-toolbar">
            <div class="toolbar">
              <button class="icon-btn" aria-label="Annuler" title="Annuler (Ctrl+Z)" :disabled="!hist?.past.length" @click="store.travel(id,'undo')">
                <AppIcon name="undo"/>
              </button>
              <button class="icon-btn" aria-label="Rétablir" title="Rétablir (Ctrl+Maj+Z)" :disabled="!hist?.future.length" @click="store.travel(id,'redo')">
                <AppIcon name="redo"/>
              </button>
              <span class="toolbar-divider"/>
              <button :ref="setGeneralSettingsTrigger" class="btn subtle small" @click="dialog='general'">
                <AppIcon name="settings" :size="18"/>
                Paramètres
              </button>
              <button v-if="isDesktop" class="btn subtle small" @click="dialog='layout'">
                <AppIcon name="layout" :size="18"/>
                Disposition
              </button>
              <button class="btn subtle small" @click="dialog='appearance'">
                <AppIcon name="palette" :size="18"/>
                Apparence
              </button>
            </div>
            <div class="toolbar board-actions">
              <span class="toolbar-action" @mouseenter="hoveredAction='duplicate';tooltipsDismissed=false" @mouseleave="hoveredAction=null">
                <button
                  class="icon-btn"
                  aria-label="Dupliquer le tableau"
                  aria-describedby="duplicate-tooltip"
                  @focus="focusedAction='duplicate';tooltipsDismissed=false"
                  @blur="focusedAction=null"
                  @click="tooltipsDismissed=true;duplicate()"
                >
                  <AppIcon name="copy" :size="18"/>
                </button>
                <span v-show="activeTooltip==='duplicate'" id="duplicate-tooltip" class="toolbar-tooltip" role="tooltip">
                  Dupliquer le tableau
                </span>
              </span>
              <span class="toolbar-action" @mouseenter="hoveredAction='delete';tooltipsDismissed=false" @mouseleave="hoveredAction=null">
                <button
                  class="icon-btn"
                  aria-label="Supprimer le tableau"
                  aria-describedby="delete-tooltip"
                  @focus="focusedAction='delete';tooltipsDismissed=false"
                  @blur="focusedAction=null"
                  @click="tooltipsDismissed=true;dialog='delete'"
                >
                  <AppIcon name="trash" :size="18"/>
                </button>
                <span v-show="activeTooltip==='delete'" id="delete-tooltip" class="toolbar-tooltip" role="tooltip">
                  Supprimer le tableau
                </span>
              </span>
            </div>
          </div>
          <SubjectLegend v-else :key="project.id" :subjects="project.subjects" :title="project.subjectsTitle??'Les matières'" @add="subjectEditor()" @edit="subjectEditor" @reorder="store.reorderSubjects(id,$event)" @remove="removeSubjects" @rename="store.renameSubjectsTitle(id,$event)"/>
        </template>
      </section>
      <section class="weeks-grid" aria-label="Calendrier de suivi">
        <template v-for="(week,index) in arranged" :key="week?.number??'empty-'+index">
          <WeekCard v-if="week" :week="week" :project="project" @select="openDay" @day="openDay"/>
          <div v-else class="week-placeholder" aria-hidden="true"/>
        </template>
      </section>
      <p class="board-footnote">
        Clique sur une zone ou sur la date pour organiser la journée : jusqu’à 4 matières par moment.
      </p>
    </div>
    <ModalDialog v-if="dialog==='edit'" title="Modifier mon objectif" @close="close">
      <ProjectForm :initial="{title:project.title,start:project.start,end:project.end}" @submit="saveProject"/>
      <p class="muted">
        Les jours en dehors de la nouvelle période restent conservés et réapparaissent si tu l'élargis.
      </p>
    </ModalDialog>
    <ModalDialog v-if="dialog==='general'||dialog==='layout'||dialog==='appearance'" :title="dialog==='general'?'Paramètres du tableau':dialog==='layout'?'Disposition des semaines':'Personnaliser mon univers'" :subtitle="'Uniquement pour ce tableau'" side="right" :fixed-content="dialog==='appearance'" :dismissible="!applyingAppearance" @close="close">
      <SettingsPanel :key="dialog" :settings="project.settings" :section="dialog" :applying="applyingAppearance" :apply-error="appearanceError" @save="saveSettings"/>
    </ModalDialog>
    <ModalDialog v-if="dialog==='switch'" title="Mes tableaux" side="left" @close="close">
      <div class="switch-list">
        <RouterLink v-for="p in store.projects" :key="p.id" :to="{name:'project',params:{id:p.id}}" :class="{active:p.id===id}" @click="close">
          <AppIcon name="calendar"/>
          <span>
            <strong>
              {{p.title}}
            </strong>
            <small>
              {{dateLabel(p.start)}} – {{dateLabel(p.end)}}
            </small>
          </span>
          <AppIcon v-if="p.id===id" name="check"/>
        </RouterLink>
      </div>
      <RouterLink class="btn primary full" :to="{path:'/',query:{inscription:'1'}}">
        <AppIcon name="plus"/>
        Nouveau tableau
      </RouterLink>
      <RouterLink class="btn subtle full" to="/espace">
        Mon espace
      </RouterLink>
    </ModalDialog>
    <ModalDialog v-if="dialog==='subject'" :title="activeSubject?'Modifier la matière':'Ajouter une matière'" @close="close">
      <SubjectEditor :subject="activeSubject" :subjects="project.subjects" @save="saveSubject" @remove="removeSubject"/>
    </ModalDialog>
    <DayEditor v-if="dialog==='day'" :key="activeDay" :date="activeDay" :day="project.days[activeDay]" :subjects="project.subjects" :settings="project.settings" :initial-slot="activeSlot" @save="saveDay" @cancel="close"/>
    <ModalDialog v-if="dialog==='delete'" title="Supprimer ce tableau ?" @close="close">
      <p>
        Cette action supprime définitivement le tableau et son historique local.
      </p>
      <div class="toolbar">
        <button class="btn subtle" @click="close">
          Annuler
        </button>
        <button class="btn danger" @click="store.removeProject(id);router.push('/espace')">
          Supprimer
        </button>
      </div>
    </ModalDialog>
  </main>
  <main v-else class="shell dashboard">
    <h1>
      Tableau introuvable.
    </h1>
    <RouterLink class="btn primary" to="/espace">
      Retour à mon espace
    </RouterLink>
  </main>
</template>
<style scoped>
.toolbar-below .board-toolbar {
  border-top: 1px solid var(--border);
  border-bottom: 0;
  padding-top: 12px;
  padding-bottom: 0;
  margin-bottom: 0;
}
.board-actions {
  margin-left: auto;
}
.toolbar-action {
  position: relative;
  display: inline-flex;
}
.toolbar-tooltip {
  position: absolute;
  bottom: calc(100% + 8px);
  right: 0;
  z-index: 2;
  width: max-content;
  max-width: calc(100vw - 48px);
  padding: 6px 10px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--surface);
  color: var(--ink);
  font-size: 12px;
  font-weight: 500;
}
.toolbar-tooltip::after {
  content: '';
  position: absolute;
  top: 100%;
  left: 0;
  width: 100%;
  height: 8px;
}
</style>
