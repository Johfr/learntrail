<script setup lang="ts">
import { reactive, computed } from 'vue';
import type { Subject, SymbolKey } from '../../types/planner';
import { uid } from '../../utils/project';
import AppIcon from '../common/AppIcon.vue';
const props = defineProps<{
    subject?: Subject;
    subjects: Subject[];
}>();
const emit = defineEmits<{
    save: [
        subject: Subject
    ];
    remove: [
        id: string
    ];
}>();
const symbols: SymbolKey[] = ['plus', 'cross', 'triangle', 'square', 'diamond', 'equals', 'slash', 'chevron', 'star', 'bars'];
const colors = [
    { value: '#b8d8ba', name: 'Vert pastel' },
    { value: '#f5cf9b', name: 'Orange pastel' },
    { value: '#bcd4f2', name: 'Bleu pastel' },
    { value: '#e4c4ed', name: 'Mauve' },
    { value: '#f2bfc1', name: 'Rose pâle' },
    { value: '#c7e2e0', name: 'Vert d’eau' },
    { value: '#f4e3a7', name: 'Jaune pastel' },
    { value: '#c7c6f5', name: 'Lavande' },
    { value: '#e9b58e', name: 'Pêche' },
    { value: '#b1c9a0', name: 'Vert sauge' },
    { value: '#f1a9c4', name: 'Rose' },
    { value: '#a2d4e5', name: 'Bleu ciel' },
];
const other = props.subjects.filter(s => s.id !== props.subject?.id);
const draft = reactive<Subject>(props.subject ? { ...props.subject } : { id: uid(), name: '', symbol: symbols.find(s => !other.some(x => x.symbol === s)) ?? 'plus', color: colors.find(c => !other.some(x => x.color === c.value))?.value ?? colors[0].value });
const customColorLabel = computed(() => `Couleur personnalisée (${draft.color})`);
const valid = computed(() => !!draft.name.trim());
const warning = computed(() => other.some(s => s.symbol === draft.symbol || s.color.toLowerCase() === draft.color.toLowerCase()));
</script>
<template>
  <form class="stack" @submit.prevent="valid&&emit('save',{...draft})">
    <label>
      Nom de la matière
      <input v-model="draft.name" required maxlength="60" placeholder="Ex. Espagnol"/>
    </label>
    <div>
      <label>
        Symbole
      </label>
      <div class="symbol-options">
        <button v-for="s in symbols" :key="s" type="button" class="symbol-option" :class="{selected:s===draft.symbol}" :aria-label="s" :aria-pressed="s===draft.symbol" @click="draft.symbol=s">
          <AppIcon :name="s"/>
        </button>
      </div>
    </div>
    <div>
      <label>
        Couleur
      </label>
      <div class="color-options">
        <button v-for="c in colors" :key="c.value" type="button" class="color-option" :style="{background:c.value}" :title="c.name" :aria-label="c.name" :data-color-label="c.name" :aria-pressed="c.value===draft.color" @click="draft.color=c.value">
          <AppIcon v-if="c.value===draft.color" name="check"/>
        </button>
        <span class="custom-color-option" :data-color-label="customColorLabel">
          <input v-model="draft.color" type="color" :title="customColorLabel" :aria-label="customColorLabel"/>
        </span>
      </div>
    </div>
    <div class="subject-preview">
      <span class="subject-swatch" :style="{background:draft.color}">
        <AppIcon :name="draft.symbol"/>
      </span>
      {{draft.name||'Aperçu'}}
    </div>
    <p v-if="warning" class="muted">
      Ce symbole ou cette couleur existe déjà. Tu peux choisir un autre repère pour les distinguer.
    </p>
    <button class="btn primary" :disabled="!valid" type="submit">
      Enregistrer
    </button>
    <button v-if="subject" class="btn danger" type="button" @click="emit('remove',subject.id)">
      Supprimer la matière et ses attributions
    </button>
  </form>
</template>
<style scoped>
.color-option,
.custom-color-option {
  position: relative;
}
.custom-color-option {
  display: inline-flex;
}
.color-option:focus-visible::after,
.custom-color-option:focus-within::after {
  content: attr(data-color-label);
  position: absolute;
  bottom: calc(100% + 8px);
  left: 0;
  z-index: 1;
  padding: 4px 8px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--surface);
  color: var(--ink);
  font-size: 12px;
  white-space: nowrap;
  pointer-events: none;
}
.custom-color-option:focus-within::after {
  right: 0;
  left: auto;
}
</style>
