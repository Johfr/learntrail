<script setup lang="ts">
import { ref, onBeforeUnmount } from 'vue';
import type { MascotKey } from '../../types/planner';
import { useMotionVisibility } from '../../composables/useMotionVisibility';
import { useWorkspaceStore } from '../../stores/workspace';
const props = withDefaults(defineProps<{
    kind: MascotKey;
    animated?: boolean;
    interactive?: boolean;
    paused?: boolean;
}>(), { animated: true, interactive: true, paused: false });
const mascot = ref<HTMLElement>();
const store = useWorkspaceStore();
const canAnimate = useMotionVisibility(mascot, () => !props.paused && !store.isAnimationPaused('companion'));
const happy = ref(false);
let timeout: ReturnType<typeof setTimeout>;
function pet() {
    if (!canAnimate.value) return;
    happy.value = true;
    clearTimeout(timeout);
    timeout = setTimeout(() => happy.value = false, 1600);
}
onBeforeUnmount(() => clearTimeout(timeout));
</script>
<template>
  <component
    :is="interactive?'button':'span'"
    v-if="kind!=='none'"
    ref="mascot"
    class="mascot"
    :class="{animated,happy,'mascot-preview':!interactive,'motion-paused':!canAnimate}"
    :type="interactive?'button':undefined"
    :aria-label="interactive?'Caresser le compagnon':undefined"
    :aria-hidden="interactive?undefined:true"
    @click="pet"
    @mouseenter="pet"
  >
    <span class="mascot-motion">
      <span class="mascot-breath">
        <svg viewBox="0 0 120 116" fill="none" aria-hidden="true">
          <ellipse cx="60" cy="105" rx="33" ry="6" fill="#243b35" opacity=".13"/>
          <g stroke="#34453f" stroke-width="2.5" stroke-linejoin="round">
            <template v-if="kind==='bear'">
              <circle cx="33" cy="25" r="15" fill="#c68c62"/>
              <circle cx="87" cy="25" r="15" fill="#c68c62"/>
              <circle cx="33" cy="25" r="8" fill="#f2c9b0" stroke="none"/>
              <circle cx="87" cy="25" r="8" fill="#f2c9b0" stroke="none"/>
              <ellipse cx="60" cy="79" rx="24" ry="25" fill="#dfab7e"/>
              <ellipse cx="60" cy="47" rx="36" ry="31" fill="#dfab7e"/>
              <ellipse cx="60" cy="59" rx="16" ry="11" fill="#f9e3ca" stroke="none"/>
              <path d="M56 55h8l-4 4Z" fill="#34453f"/>
              <path d="M40 95q-14 10 2 10h10m28-10q14 10-2 10H68" fill="#dfab7e"/>
            </template>
            <template v-else-if="kind==='alien'">
              <path d="M35 32Q-1 0 8 45l21 18M85 32q36-32 27 13L91 63" fill="#9cb8ef"/>
              <path d="M30 35 12 23q0 20 17 29m61-17 18-12q0 20-17 29" fill="#e9b9d8" stroke="none"/>
              <ellipse cx="60" cy="80" rx="27" ry="23" fill="#9cb8ef"/>
              <ellipse cx="60" cy="48" rx="35" ry="30" fill="#9cb8ef"/>
              <ellipse cx="60" cy="83" rx="15" ry="17" fill="#d5e4ff" stroke="none"/>
            </template>
            <template v-else>
              <path d="M60 18V8"/>
              <circle cx="60" cy="6" r="4" fill="#f3bb70"/>
              <rect x="39" y="69" width="42" height="32" rx="11" fill="#a7c7c0"/>
              <path d="M39 79H25v14m56-14h14v14" stroke-width="6" stroke-linecap="round"/>
              <rect x="24" y="19" width="72" height="58" rx="22" fill="#e0e9dc"/>
              <rect x="34" y="32" width="52" height="32" rx="12" fill="#c0ddd5"/>
              <path d="M53 88h14" stroke="#e9a05e" stroke-width="5" stroke-linecap="round"/>
            </template>
            <g v-if="!happy" fill="#34453f" stroke="none">
              <ellipse cx="46" cy="46" rx="3.5" ry="5"/>
              <ellipse cx="74" cy="46" rx="3.5" ry="5"/>
            </g>
            <path v-else d="M40 47q6-8 12 0m16 0q6-8 12 0" stroke-linecap="round"/>
            <path d="M54 62q6 6 12 0" stroke-linecap="round"/>
            <g fill="#f2a4ad" opacity=".8" stroke="none">
              <ellipse cx="38" cy="56" rx="6" ry="3"/>
              <ellipse cx="82" cy="56" rx="6" ry="3"/>
            </g>
          </g>
          <path v-if="happy" d="M98 11q-5-7-10 0t10 13q15-9 10-13t-10 0" fill="#ed8e9e"/>
        </svg>
      </span>
    </span>
    <span v-if="interactive" class="mascot-hand" aria-hidden="true">
      ✋
    </span>
    <span v-if="interactive" class="mascot-caption">
      {{happy?'Encore !':'On avance ensemble.'}}
    </span>
  </component>
</template>
<style scoped>
.mascot-preview {
  cursor: inherit;
}
</style>
