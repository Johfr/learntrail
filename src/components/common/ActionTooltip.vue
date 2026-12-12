<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId } from 'vue';

defineProps<{ text: string }>();
const descriptionId = useId();
const anchor = ref<HTMLElement>();
const tooltip = ref<HTMLElement>();
const hovered = ref(false);
const focused = ref(false);
const dismissed = ref(false);
const visible = computed(() => !dismissed.value && (hovered.value || focused.value));
const position = ref({ left: '0px', top: '0px' });

async function show(source: 'hover' | 'focus') {
    if (source === 'hover') hovered.value = true;
    else focused.value = true;
    dismissed.value = false;
    await nextTick();
    positionTooltip();
}
function positionTooltip() {
    if (!visible.value || !anchor.value || !tooltip.value) return;
    const bounds = anchor.value.getBoundingClientRect();
    if (bounds.bottom < 0 || bounds.top > window.innerHeight) {
        dismiss();
        return;
    }
    const tip = tooltip.value.getBoundingClientRect();
    position.value = {
        left: `${Math.max(8, Math.min(bounds.left, window.innerWidth - tip.width - 8))}px`,
        top: `${bounds.bottom + tip.height + 16 <= window.innerHeight ? bounds.bottom + 8 : bounds.top - tip.height - 8}px`,
    };
}
function dismiss() { dismissed.value = true; }
function onKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape') dismiss();
}
function focusOut(event: FocusEvent) {
    if (!(event.relatedTarget instanceof Node) || !anchor.value?.contains(event.relatedTarget)) focused.value = false;
}
// Keep a focused tooltip attached when the browser scrolls its button into view.
onMounted(() => {
    window.addEventListener('scroll', positionTooltip, true);
    window.addEventListener('resize', positionTooltip);
    window.addEventListener('keydown', onKeydown);
});
onBeforeUnmount(() => {
    window.removeEventListener('scroll', positionTooltip, true);
    window.removeEventListener('resize', positionTooltip);
    window.removeEventListener('keydown', onKeydown);
});
</script>

<template>
  <span ref="anchor" class="action-tooltip" @mouseenter="show('hover')" @mouseleave="hovered=false" @focusin="show('focus')" @focusout="focusOut">
    <slot :id="descriptionId"/>
    <span v-show="visible" :id="descriptionId" ref="tooltip" class="action-tooltip-content" role="tooltip" :style="position">{{text}}</span>
  </span>
</template>

<style scoped>
.action-tooltip { display: inline-flex; }
.action-tooltip-content {
  position: fixed;
  z-index: 20;
  width: max-content;
  max-width: min(260px,calc(100vw - 16px));
  padding: 6px 9px;
  border: 1px solid var(--border);
  border-radius: 7px;
  background: var(--surface);
  color: var(--ink);
  box-shadow: var(--shadow);
  font-size: 12px;
  font-weight: 400;
  text-align: left;
}
.action-tooltip-content::before {
  content: '';
  position: absolute;
  inset: -8px 0;
  z-index: -1;
}
</style>
