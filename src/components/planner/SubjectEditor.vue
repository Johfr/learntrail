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
const colors = ['#b8d8ba', '#f5cf9b', '#bcd4f2', '#e4c4ed', '#f2bfc1', '#c7e2e0', '#f4e3a7', '#c7c6f5', '#e9b58e', '#b1c9a0', '#f1a9c4', '#a2d4e5'];
const other = props.subjects.filter(s => s.id !== props.subject?.id);
const draft = reactive<Subject>(props.subject ? { ...props.subject } : { id: uid(), name: '', symbol: symbols.find(s => !other.some(x => x.symbol === s)) ?? 'plus', color: colors.find(c => !other.some(x => x.color === c)) ?? colors[0] });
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
        <button v-for="c in colors" :key="c" type="button" class="color-option" :style="{background:c}" :aria-label="c" :aria-pressed="c===draft.color" @click="draft.color=c">
          <AppIcon v-if="c===draft.color" name="check"/>
        </button>
        <input v-model="draft.color" type="color" aria-label="Couleur personnalisée"/>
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
