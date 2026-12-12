<script setup lang="ts">
import { computed, reactive } from 'vue';
import type { ProjectSettings, Segments, WeekColumns, ThemeKey, MascotKey, ToolbarPosition } from '../../types/planner';
import { clone } from '../../utils/project';
import { arrangeWeeks } from '../../utils/dates';
import Mascot from '../visual/Mascot.vue';
import AppIcon from '../common/AppIcon.vue';
const props = withDefaults(defineProps<{
    settings: ProjectSettings;
    section: 'general' | 'layout' | 'appearance';
    applying?: boolean;
    applyError?: string;
}>(), { applying: false, applyError: '' });
const emit = defineEmits<{
    save: [
        settings: ProjectSettings
    ];
}>();
const draft = reactive(clone(props.settings));
const applyLabel = computed(() => props.applying ? 'Application du thème…' : 'Appliquer à ce tableau');
draft.appearance.toolbarPosition ??= 'above';
const toolbarPositions: { key: ToolbarPosition; label: string }[] = [
    { key: 'above', label: 'Paramètres au-dessus' },
    { key: 'below', label: 'Paramètres en dessous' },
];
const nums: Segments[] = [1, 2, 3];
const weekColumns: WeekColumns[] = [1, 2, 3, 4, 5];
const weekPreview = computed(() => arrangeWeeks([1, 2, 3, 4, 5, 6], draft.columns, draft.order));
const themes: {
    key: ThemeKey;
    name: string;
    desc: string;
}[] = [
    { key: 'studio', name: 'Studio', desc: 'Épuré, naturel' },
    { key: 'forest', name: 'Forêt', desc: 'Paysage végétal' },
    { key: 'forest-winter', name: 'Forêt hiver', desc: 'Paysage enneigé' },
    { key: 'kawaii', name: 'Kawaii', desc: 'Pastel et joyeux' },
    { key: 'cosmic', name: 'Cosmos', desc: 'Rêve et étoiles' },
];
const mascots: {
    key: MascotKey;
    label: string;
}[] = [{ key: 'bear', label: 'Ourson' }, { key: 'alien', label: 'Petit alien' }, { key: 'robot', label: 'Robot' }, { key: 'none', label: 'Aucun' }];
</script>
<template>
  <form class="stack settings-panel" :class="{'appearance-panel':section==='appearance'}" @submit.prevent="!applying && emit('save',clone(draft))">
    <template v-if="section==='general'">
      <div>
        <label>
          Nombre de zones par jour
        </label>
        <div class="segmented">
          <button v-for="n in nums" :key="n" type="button" :class="{active:draft.segments===n}" @click="draft.segments=n">
            {{n}}
          </button>
        </div>
        <p class="muted">
          S'applique aux jours sans format personnalisé. Les zones masquées gardent leurs données.
        </p>
      </div>
      <label>
        Affichage des matières
        <select v-model="draft.representation">
          <option value="both">
            Symbole et couleur
          </option>
          <option value="symbol">
            Symbole uniquement
          </option>
          <option value="color">
            Couleur uniquement
          </option>
        </select>
      </label>
    </template>
    <template v-else-if="section==='layout'">
      <div>
        <label>
          Nombre de colonnes
        </label>
        <div class="segmented" role="group" aria-label="Nombre de colonnes">
          <button v-for="n in weekColumns" :key="n" type="button" :class="{active:draft.columns===n}" :aria-pressed="draft.columns===n" @click="draft.columns=n">
            {{n}}
          </button>
        </div>
      </div>
      <label>
        Ordre des semaines
        <select v-model="draft.order">
          <option value="column">
            De haut en bas, puis à droite
          </option>
          <option value="row">
            De gauche à droite, puis en bas
          </option>
        </select>
      </label>
      <div class="layout-preview" :style="{gridTemplateColumns:`repeat(${draft.columns},1fr)`}">
        <span v-for="(week,index) in weekPreview" :key="index" :class="{'preview-placeholder':week===null}" :aria-hidden="week===null">
          {{week===null?'':`S${week}`}}
        </span>
      </div>
      <small class="muted">
        Ce choix s’applique sur ordinateur. Sur mobile : 1 colonne ; sur tablette : 2 colonnes.
      </small>
    </template>
    <div v-else class="stack appearance-options" role="region" aria-label="Options d’apparence" tabindex="0" :inert="applying">
      <fieldset class="toolbar-position">
        <legend>Position de la barre des paramètres</legend>
        <div class="toolbar-position-options">
          <button
            v-for="position in toolbarPositions"
            :key="position.key"
            type="button"
            class="appearance-choice toolbar-position-choice"
            :aria-pressed="draft.appearance.toolbarPosition===position.key"
            @click="draft.appearance.toolbarPosition=position.key"
          >
            <span class="toolbar-position-preview" :class="{reversed:position.key==='below'}" aria-hidden="true">
              <span class="preview-row preview-settings">
                <AppIcon name="settings" :size="14"/>
                Paramètres
              </span>
              <span class="preview-row preview-subjects">
                <span class="preview-swatches"><i/><i/><i/></span>
                Matières
              </span>
            </span>
            <span class="toolbar-position-label">
              <AppIcon v-if="draft.appearance.toolbarPosition===position.key" name="check" :size="16"/>
              {{position.label}}
            </span>
          </button>
        </div>
      </fieldset>
      <label>
        Thème
      </label>
      <div class="theme-options">
        <button
          v-for="t in themes"
          :key="t.key"
          type="button"
          class="appearance-choice theme-choice"
          :aria-pressed="draft.appearance.theme===t.key"
          @click="draft.appearance.theme=t.key"
        >
          <span class="theme-preview" :class="'sample-'+t.key" aria-hidden="true"/>
          <span class="theme-choice-title">
            <strong>{{t.name}}</strong>
            <AppIcon v-if="draft.appearance.theme===t.key" name="check" :size="16"/>
          </span>
          <small>
            {{t.desc}}
          </small>
        </button>
      </div>
      <label>
        Police
        <select v-model="draft.appearance.font">
          <option value="system">
            Moderne
          </option>
          <option value="rounded">
            Arrondie
          </option>
          <option value="serif">
            Éditoriale
          </option>
          <option value="mono">
            Monospace
          </option>
        </select>
      </label>
      <div class="custom-color">
        <label>
          Couleur de bordure
          <input type="color" :value="draft.appearance.border??'#b9c9b9'" @input="draft.appearance.border=($event.target as HTMLInputElement).value"/>
        </label>
        <button type="button" class="text-btn" @click="draft.appearance.border=null">
          Par défaut
        </button>
      </div>
      <div class="custom-color">
        <label>
          Fond du tableau
          <input type="color" :value="draft.appearance.background??'#ffffff'" @input="draft.appearance.background=($event.target as HTMLInputElement).value"/>
        </label>
        <button type="button" class="text-btn" @click="draft.appearance.background=null">
          Par défaut
        </button>
      </div>
      <label>
        Compagnon
      </label>
      <div class="mascot-options">
        <button
          v-for="m in mascots"
          :key="m.key"
          type="button"
          class="appearance-choice mascot-option"
          :aria-label="m.label"
          :aria-pressed="draft.appearance.mascot===m.key"
          @click="draft.appearance.mascot=m.key"
        >
          <Mascot v-if="m.key!=='none'" :kind="m.key" :animated="false" :interactive="false"/>
          <span v-else class="no-mascot" aria-hidden="true">
            —
          </span>
          <span class="mascot-option-label">
            {{m.label}}
            <AppIcon v-if="draft.appearance.mascot===m.key" name="check" :size="16"/>
          </span>
        </button>
      </div>
    </div>
    <div class="settings-actions">
      <p v-if="applyError" class="apply-error" role="alert">{{applyError}}</p>
      <button class="btn primary full" type="submit" :disabled="applying" :aria-busy="applying" :aria-label="applyLabel">
        <span v-if="applying" class="settings-spinner" aria-hidden="true"/>
        <span role="status">{{applyLabel}}</span>
      </button>
    </div>
  </form>
</template>
<style scoped>
.layout-preview .preview-placeholder { visibility: hidden; }
.settings-actions button[aria-busy=true] {
  opacity: 1;
  cursor: progress;
}
.settings-spinner {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
  border: 2px solid currentColor;
  border-right-color: transparent;
  border-radius: 50%;
  animation: settings-spin .7s linear infinite;
}
.apply-error {
  margin-bottom: 8px;
  color: var(--danger);
  font-size: 13px;
}
@keyframes settings-spin {
  to { transform: rotate(360deg); }
}
.appearance-choice {
  min-width: 0;
  border: 2px solid var(--border);
  background: var(--surface);
  color: var(--ink);
  text-align: left;
}
.appearance-choice[aria-pressed=true] {
  border-color: var(--accent);
}
.theme-preview {
  width: 100%;
  height: 28px;
  border-radius: 6px;
}
.theme-choice-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  width: 100%;
}
.mascot-option-label {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 5px;
  font-size: 13px;
  font-weight: 650;
}
.appearance-panel {
  height: 100%;
  gap: 0;
}
.appearance-options {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 6px 6px 14px;
}
.appearance-options > * {
  flex-shrink: 0;
}
.appearance-panel .settings-actions {
  flex-shrink: 0;
  border-top: 1px solid var(--border);
  padding-top: 14px;
  padding-bottom: env(safe-area-inset-bottom, 0px);
  background: var(--surface);
}
.toolbar-position {
  border: 0;
  padding: 0;
  margin: 0;
  min-width: 0;
}
.toolbar-position legend {
  padding: 0;
  margin-bottom: 8px;
  font-size: 13px;
  font-weight: 650;
}
.toolbar-position-options {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
.toolbar-position-choice {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 10px;
  border-radius: 10px;
}
.toolbar-position-preview {
  display: flex;
  flex-direction: column;
  gap: 5px;
  width: 100%;
}
.toolbar-position-preview.reversed {
  flex-direction: column-reverse;
}
.preview-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 32px;
  border: 1px solid var(--border);
  border-radius: 5px;
  font-size: 11px;
}
.preview-settings {
  background: var(--surface-soft);
}
.preview-swatches {
  display: flex;
  gap: 2px;
}
.preview-swatches i {
  width: 7px;
  height: 12px;
  border-radius: 2px;
  background: #b8d8ba;
}
.preview-swatches i:nth-child(2) {
  background: #f5cf9b;
}
.preview-swatches i:nth-child(3) {
  background: #bcd4f2;
}
.toolbar-position-label {
  display: flex;
  align-items: flex-start;
  gap: 4px;
  font-size: 12px;
  font-weight: 650;
}
.toolbar-position-label svg {
  flex-shrink: 0;
}
</style>
