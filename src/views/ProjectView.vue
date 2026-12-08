<script setup lang="ts">
import { computed, ref, watch, onMounted, onBeforeUnmount } from 'vue';
import { useRouter } from 'vue-router';
import { useWorkspaceStore } from '../stores/workspace';
import { arrangeWeeks, dateLabel, daysBetween, longDate, weeksFor } from '../utils/dates';
import { effectiveSegments, progress } from '../utils/project';
import type { ProjectDraft, ProjectSettings, Segments, Subject } from '../types/planner';
import AppIcon from '../components/common/AppIcon.vue';
import ModalDialog from '../components/common/ModalDialog.vue';
import WeekCard from '../components/planner/WeekCard.vue';
import ProjectForm from '../components/planner/ProjectForm.vue';
import SubjectEditor from '../components/planner/SubjectEditor.vue';
import SettingsPanel from '../components/planner/SettingsPanel.vue';
import ThemeScene from '../components/visual/ThemeScene.vue';
import Mascot from '../components/visual/Mascot.vue';
const props = defineProps<{
    id: string;
}>(), store = useWorkspaceStore(), router = useRouter();
const project = computed(() => store.getProject(props.id));
const weeks = computed(() => project.value ? weeksFor(project.value.start, project.value.end) : []);
const metrics = computed(() => project.value ? progress(project.value) : { filled: 0, total: 0, days: 0 });
const percent = computed(() => metrics.value.total ? Math.round(metrics.value.filled / metrics.value.total * 100) : 0);
const width = ref(window.innerWidth);
function resize() {
    width.value = window.innerWidth;
}
const columns = computed(() => Math.min(project.value?.settings.columns ?? 1, width.value < 760 ? 1 : width.value < 1160 ? 2 : 3));
const arranged = computed(() => arrangeWeeks(weeks.value, columns.value, project.value?.settings.order ?? 'column'));
const dialog = ref<'edit' | 'general' | 'layout' | 'appearance' | 'switch' | 'subject' | 'day' | 'slot' | 'delete' | null>(null);
const activeSubject = ref<Subject>();
const activeDay = ref(''), activeSlot = ref(0);
const nums: Segments[] = [1, 2, 3];
const activeSegments = computed(() => project.value && activeDay.value ? effectiveSegments(project.value, activeDay.value) : 2);
const activeAssignment = computed(() => project.value?.days[activeDay.value]?.slots[activeSlot.value] ?? null);
const hist = computed(() => store.history[props.id]);
const appearance = computed(() => project.value?.settings.appearance);
const boardStyle = computed(() => {
    const a = appearance.value;
    return { '--week-cols': String(columns.value), ...(a?.border ? { '--board-border': a.border } : {}), ...(a?.background ? { '--board-custom': a.background } : {}), ...(a?.background ? { '--board-custom-ink': contrast(a.background) } : {}) };
});
function contrast(hex: string) {
    const rgb = hex.match(/[a-f\d]{2}/gi)?.map(x => parseInt(x, 16) / 255) ?? [1, 1, 1];
    return (rgb[0] * .299 + rgb[1] * .587 + rgb[2] * .114) > .52 ? '#24332e' : '#f6f7f1';
}
function close() {
    dialog.value = null;
}
function subjectEditor(s?: Subject) {
    activeSubject.value = s;
    dialog.value = 'subject';
}
function openDay(key: string, index?: number) {
    activeDay.value = key;
    activeSlot.value = index ?? 0;
    dialog.value = index === undefined ? 'day' : 'slot';
}
function saveProject(d: ProjectDraft) {
    store.editProject(props.id, d);
    close();
}
function saveSettings(s: ProjectSettings) {
    store.commit(props.id, p => {
        p.settings = s;
    });
    close();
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
function assign(id: string | null) {
    store.setSlot(props.id, activeDay.value, activeSlot.value, id);
    close();
}
function setSegments(n: Segments | undefined) {
    store.setDaySegments(props.id, activeDay.value, n);
    if (activeSlot.value >= activeSegments.value)
        activeSlot.value = activeSegments.value - 1;
}
function duplicate() {
    const id = store.duplicateProject(props.id);
    if (id)
        router.push({ name: 'project', params: { id } });
}
function keyboard(e: KeyboardEvent) {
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
    window.removeEventListener('resize', resize);
    window.removeEventListener('keydown', keyboard);
});
watch(() => props.id, close);
</script>
<template>
  <main v-if="project&&appearance" class="project-page" :class="['theme-'+appearance.theme,'font-'+appearance.font]" :style="boardStyle">
    <ThemeScene :theme="appearance.theme" :animated="appearance.animations"/>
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
      <section class="project-heading">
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
          <Mascot :kind="appearance.mascot" :animated="appearance.animations"/>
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
          </div>
        </div>
      </section>
      <section class="board-controls">
        <div class="legend-header">
          <div>
            <span class="eyebrow">
              TES REPÈRES
            </span>
            <h2>
              Les matières
            </h2>
          </div>
          <button class="btn subtle small" @click="subjectEditor()">
            <AppIcon name="plus" :size="16"/>
            Ajouter
          </button>
        </div>
        <div class="legend">
          <button v-for="s in project.subjects" :key="s.id" class="legend-item" @click="subjectEditor(s)">
            <span class="subject-swatch" :style="{background:s.color}">
              <AppIcon :name="s.symbol" :size="17"/>
            </span>
            {{s.name}}
            <AppIcon name="edit" :size="13" class="legend-edit"/>
          </button>
          <span v-if="!project.subjects.length" class="muted">
            Ajoute ta première matière.
          </span>
        </div>
        <div class="board-toolbar">
          <div class="toolbar">
            <button class="icon-btn" aria-label="Annuler" title="Annuler (Ctrl+Z)" :disabled="!hist?.past.length" @click="store.travel(id,'undo')">
              <AppIcon name="undo"/>
            </button>
            <button class="icon-btn" aria-label="Rétablir" title="Rétablir (Ctrl+Maj+Z)" :disabled="!hist?.future.length" @click="store.travel(id,'redo')">
              <AppIcon name="redo"/>
            </button>
            <span class="toolbar-divider"/>
            <button class="btn subtle small" @click="dialog='general'">
              <AppIcon name="settings" :size="18"/>
              Paramètres
            </button>
            <button class="btn subtle small" @click="dialog='layout'">
              <AppIcon name="layout" :size="18"/>
              Disposition
            </button>
            <button class="btn subtle small" @click="dialog='appearance'">
              <AppIcon name="palette" :size="18"/>
              Apparence
            </button>
          </div>
          <div class="toolbar">
            <button class="icon-btn" aria-label="Dupliquer le tableau" @click="duplicate">
              <AppIcon name="copy" :size="18"/>
            </button>
            <button class="icon-btn" aria-label="Supprimer le tableau" @click="dialog='delete'">
              <AppIcon name="trash" :size="18"/>
            </button>
          </div>
        </div>
      </section>
      <section class="weeks-grid" aria-label="Calendrier de suivi">
        <template v-for="(week,index) in arranged" :key="week?.number??'empty-'+index">
          <WeekCard v-if="week" :week="week" :project="project" @select="openDay" @day="openDay"/>
          <div v-else class="week-placeholder" aria-hidden="true"/>
        </template>
      </section>
      <p class="board-footnote">
        Clique sur une zone pour noter une matière, sur la date pour modifier le format de la journée.
      </p>
    </div>
    <ModalDialog v-if="dialog==='edit'" title="Modifier mon objectif" @close="close">
      <ProjectForm :initial="{title:project.title,start:project.start,end:project.end}" @submit="saveProject"/>
      <p class="muted">
        Les jours en dehors de la nouvelle période restent conservés et réapparaissent si tu l'élargis.
      </p>
    </ModalDialog>
    <ModalDialog v-if="dialog==='general'||dialog==='layout'||dialog==='appearance'" :title="dialog==='general'?'Paramètres du tableau':dialog==='layout'?'Disposition des semaines':'Personnaliser mon univers'" :subtitle="'Uniquement pour ce tableau'" side="right" @close="close">
      <SettingsPanel :key="dialog" :settings="project.settings" :section="dialog" @save="saveSettings"/>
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
    <ModalDialog v-if="dialog==='day'||dialog==='slot'" :title="longDate(activeDay)" :subtitle="'Format et apprentissages de cette journée'" @close="close">
      <div class="stack">
        <div>
          <label>
            Zones de la journée
          </label>
          <div class="segmented">
            <button v-for="n in nums" :key="n" :class="{active:n===activeSegments}" @click="setSegments(n)">
              {{n}}
            </button>
          </div>
          <button class="text-btn" @click="setSegments(undefined)">
            Reprendre le format général ({{project.settings.segments}})
          </button>
        </div>
        <div class="segmented">
          <button v-for="n in activeSegments" :key="n" :class="{active:activeSlot===n-1}" @click="activeSlot=n-1;dialog='slot'">
            {{activeSegments===1?'Journée':activeSegments===2?['Matin','Après-midi'][n-1]:['Matin','Après-midi','Soir'][n-1]}}
          </button>
        </div>
        <div class="assignment-list">
          <button v-for="s in project.subjects" :key="s.id" :class="{selected:s.id===activeAssignment}" @click="assign(s.id)">
            <span class="subject-swatch" :style="{background:s.color}">
              <AppIcon :name="s.symbol"/>
            </span>
            {{s.name}}
            <AppIcon v-if="s.id===activeAssignment" name="check" class="assignment-check"/>
          </button>
          <button @click="assign(null)">
            <span class="subject-swatch blank-swatch">
              <AppIcon name="cross"/>
            </span>
            Effacer cette zone
          </button>
        </div>
      </div>
    </ModalDialog>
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
