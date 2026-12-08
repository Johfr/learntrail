<script setup lang="ts">
import { computed, reactive } from 'vue';
import type { ProjectDraft } from '../../types/planner';
import { addDays, daysBetween, today, validRange, weeksFor } from '../../utils/dates';
import DateRangePicker from '../common/DateRangePicker.vue';
const props = defineProps<{
    initial?: ProjectDraft;
    register?: boolean;
    busy?: boolean;
}>();
const emit = defineEmits<{
    submit: [
        draft: ProjectDraft,
        nickname: string
    ];
}>();
const draft = reactive<ProjectDraft>(props.initial ? { ...props.initial } : { title: '', start: today(), end: addDays(today(), 27) });
const state = reactive({ nickname: '' });
const valid = computed(() => validRange(draft.start, draft.end) && !!draft.title.trim() && (!props.register || !!state.nickname.trim()));
</script>
<template>
  <form class="stack" @submit.prevent="valid&&emit('submit',{...draft},state.nickname)">
    <label v-if="register">
      Ton pseudo
      <input v-model="state.nickname" required maxlength="40" placeholder="Ex. Alex" autocomplete="nickname"/>
    </label>
    <label>
      Ton objectif
      <input v-model="draft.title" required maxlength="120" placeholder="Ex. Apprendre une langue"/>
    </label>
    <DateRangePicker v-model:start="draft.start" v-model:end="draft.end"/>
    <div v-if="validRange(draft.start,draft.end)" class="info-pill">
      {{daysBetween(draft.start,draft.end)}} jours · {{weeksFor(draft.start,draft.end).length}} semaines calendaires
    </div>
    <p v-else class="muted">
      Choisis une période valide, de 1 jour à 3 ans environ.
    </p>
    <button class="btn primary full" type="submit" :disabled="!valid||busy">
      {{initial?'Enregistrer les modifications':'Créer mon tableau'}}
      <span aria-hidden="true">
        →
      </span>
    </button>
    <small v-if="register" class="muted">
      Profil local, sans mot de passe ni compte distant.
    </small>
  </form>
</template>
