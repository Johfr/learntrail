<script setup lang="ts">
import { reactive } from 'vue';
import type { ProjectSettings, Segments, ThemeKey, MascotKey } from '../../types/planner';
import { clone } from '../../utils/project';
import Mascot from '../visual/Mascot.vue';
const props = defineProps<{
    settings: ProjectSettings;
    section: 'general' | 'layout' | 'appearance';
}>();
const emit = defineEmits<{
    save: [
        settings: ProjectSettings
    ];
}>();
const draft = reactive(clone(props.settings));
const nums: Segments[] = [1, 2, 3];
const themes: {
    key: ThemeKey;
    name: string;
    desc: string;
}[] = [{ key: 'studio', name: 'Studio', desc: 'Épuré, naturel' }, { key: 'forest', name: 'Forêt', desc: 'Paysage végétal' }, { key: 'kawaii', name: 'Kawaii', desc: 'Pastel et joyeux' }, { key: 'cosmic', name: 'Cosmos', desc: 'Rêve et étoiles' }];
const mascots: {
    key: MascotKey;
    label: string;
}[] = [{ key: 'bear', label: 'Ourson' }, { key: 'alien', label: 'Petit alien' }, { key: 'robot', label: 'Robot' }, { key: 'none', label: 'Aucun' }];
</script>
<template>
  <form class="stack settings-panel" @submit.prevent="emit('save',clone(draft))">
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
        <div class="segmented">
          <button v-for="n in nums" :key="n" type="button" :class="{active:draft.columns===n}" @click="draft.columns=n">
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
        <span v-for="i in 6" :key="i">
          S{{draft.order==='row'?i:((i-1)%draft.columns)*Math.ceil(6/draft.columns)+Math.floor((i-1)/draft.columns)+1}}
        </span>
      </div>
      <small class="muted">
        Sur écran étroit, le tableau se réorganise en ordre chronologique.
      </small>
    </template>
    <template v-else>
      <label>
        Thème
      </label>
      <div class="theme-options">
        <button v-for="t in themes" :key="t.key" type="button" class="theme-choice" :class="['sample-'+t.key,{selected:draft.appearance.theme===t.key}]" @click="draft.appearance.theme=t.key">
          <strong>
            {{t.name}}
          </strong>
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
        <div v-for="m in mascots" :key="m.key" class="mascot-option" :class="{selected:draft.appearance.mascot===m.key}">
          <Mascot v-if="m.key!=='none'" :kind="m.key" :animated="false"/>
          <span v-else class="no-mascot">
            —
          </span>
          <button type="button" class="text-btn" @click="draft.appearance.mascot=m.key">
            {{m.label}} {{draft.appearance.mascot===m.key?'✓':''}}
          </button>
        </div>
      </div>
      <label class="check-label">
        <input v-model="draft.appearance.animations" type="checkbox"/>
        Activer les animations
      </label>
    </template>
    <button class="btn primary full" type="submit">
      Appliquer à ce tableau
    </button>
  </form>
</template>
