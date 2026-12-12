<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import type { AnimationPauseKey } from '../../types/planner';
import { useWorkspaceStore } from '../../stores/workspace';
import AppIcon from '../common/AppIcon.vue';

const store = useWorkspaceStore();
const route = useRoute();
const open = ref(false);
const container = ref<HTMLElement>();
const trigger = ref<HTMLButtonElement>();
const panel = ref<HTMLElement>();
const choices: { key: AnimationPauseKey; label: string; description: string }[] = [
    { key: 'all', label: 'Tout mettre en pause', description: 'Conserve les choix ci-dessous pour la reprise.' },
    { key: 'decor', label: 'Décor de l’entête', description: 'Arbres, nuages, étoiles…' },
    { key: 'companion', label: 'Compagnon', description: 'Mouvements et réactions au survol ou au clic.' },
    { key: 'extras', label: 'Effets supplémentaires', description: 'Feuilles, neige, traîneau, satellite et astronaute.' },
];

function close() {
    open.value = false;
}
function onOutsidePointer(event: PointerEvent) {
    if (event.target instanceof Node && !container.value?.contains(event.target)) close();
}
function onFocusOut(event: FocusEvent) {
    if (event.relatedTarget instanceof Node && !container.value?.contains(event.relatedTarget)) close();
}
function onEscape(event: KeyboardEvent) {
    if (!open.value) return;
    event.preventDefault();
    event.stopPropagation();
    close();
    trigger.value?.focus();
}
async function focusFirstSwitch() {
    open.value = true;
    await nextTick();
    panel.value?.querySelector<HTMLButtonElement>('[role="switch"]')?.focus();
}

watch(() => route.fullPath, close);
onMounted(() => document.addEventListener('pointerdown', onOutsidePointer));
onBeforeUnmount(() => document.removeEventListener('pointerdown', onOutsidePointer));
</script>

<template>
  <div ref="container" class="animation-menu" @focusout="onFocusOut" @keydown.esc="onEscape">
    <button
      ref="trigger"
      type="button"
      class="btn animation-menu-trigger"
      aria-label="Animations"
      aria-controls="animation-controls"
      :aria-expanded="open"
      @click="open=!open"
      @keydown.down.prevent="focusFirstSwitch"
    >
      <AppIcon name="bars" :size="18"/>
      <span class="animation-menu-label">Animations</span>
    </button>
    <div v-if="open" id="animation-controls" ref="panel" class="animation-menu-panel" role="group" aria-labelledby="animation-controls-title">
      <h2 id="animation-controls-title">Animations</h2>
      <p class="animation-menu-help">Activez un interrupteur pour mettre en pause.</p>
      <ul class="animation-options">
        <li v-for="choice in choices" :key="choice.key">
          <button
            type="button"
            class="animation-option"
            role="switch"
            :aria-checked="store.animationPauses[choice.key]"
            :aria-labelledby="`animation-label-${choice.key}`"
            :aria-describedby="`animation-description-${choice.key}`"
            :disabled="choice.key!=='all' && store.animationPauses.all"
            @click="store.setAnimationPaused(choice.key,!store.animationPauses[choice.key])"
          >
            <span class="animation-option-copy">
              <span :id="`animation-label-${choice.key}`" class="animation-option-label">{{choice.label}}</span>
              <span :id="`animation-description-${choice.key}`" class="animation-option-description">{{choice.description}}</span>
            </span>
            <span class="animation-switch" aria-hidden="true"><span/></span>
          </button>
        </li>
      </ul>
      <p class="animation-menu-help">Choix enregistrés pour tous vos tableaux. La réduction des mouvements du système reste prioritaire.</p>
    </div>
  </div>
</template>

<style scoped>
.animation-menu-trigger {
  border-color: var(--border);
}
.animation-menu-trigger:hover,
.animation-menu-trigger[aria-expanded=true] {
  background: var(--surface-soft);
}
.animation-menu-panel {
  position: absolute;
  top: calc(100% - 6px);
  right: clamp(16px,4vw,64px);
  width: min(360px,calc(100vw - 32px));
  max-height: calc(100dvh - 90px);
  overflow-y: auto;
  padding: 18px;
  border: 1px solid var(--border);
  border-radius: 16px;
  background: var(--surface);
  box-shadow: var(--shadow);
}
.animation-menu-panel h2 {
  font-size: 17px;
  margin-bottom: 4px;
}
.animation-menu-help {
  color: var(--muted);
  font-size: 12px;
}
.animation-options {
  list-style: none;
  padding: 0;
  margin: 14px 0;
}
.animation-options li:first-child {
  border-bottom: 1px solid var(--border);
  padding-bottom: 7px;
  margin-bottom: 7px;
}
.animation-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  width: 100%;
  padding: 10px 6px;
  border-radius: 8px;
  text-align: left;
}
.animation-option:hover:not(:disabled) {
  background: var(--surface-soft);
}
.animation-option-copy {
  display: grid;
  gap: 3px;
}
.animation-option-label {
  font-size: 14px;
  font-weight: 650;
}
.animation-option-description {
  color: var(--muted);
  font-size: 12px;
}
.animation-switch {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  width: 40px;
  height: 24px;
  padding: 3px;
  border: 1px solid var(--muted);
  border-radius: 20px;
}
.animation-switch>span {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--muted);
}
.animation-option[aria-checked=true] .animation-switch {
  border-color: var(--accent);
  background: var(--accent);
}
.animation-option[aria-checked=true] .animation-switch>span {
  background: var(--accent-ink);
  transform: translateX(16px);
}
@media(max-width:600px) {
  .animation-menu-label {
    display: none;
  }
}
</style>
