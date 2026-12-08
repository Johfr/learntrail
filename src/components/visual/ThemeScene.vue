<script setup lang="ts">
import type { ThemeKey } from '../../types/planner';
defineProps<{
    theme: ThemeKey;
    animated: boolean;
}>();
</script>
<template>
  <div class="theme-scene" :class="[theme,{animated}]" aria-hidden="true">
    <svg v-if="theme==='forest'" viewBox="0 0 1200 360" preserveAspectRatio="xMidYMax slice">
      <circle cx="945" cy="79" r="50" fill="#f5d790" opacity=".5"/>
      <g class="clouds" fill="#fff" opacity=".6">
        <path d="M95 85q-13-25 16-28 15-36 45-9 33-10 42 13 23 0 25 24Z"/>
        <path d="M690 68q-12-24 13-27 21-33 47-8 28-10 38 14 25 0 26 21Z"/>
      </g>
      <path d="M0 271Q140 147 310 252T620 235T940 243T1200 214V360H0Z" fill="#9dbf9e" opacity=".42"/>
      <path d="M0 300Q145 223 335 300T670 282T1000 294T1200 263V360H0Z" fill="#6c9d82" opacity=".27"/>
      <g fill="#7eab79" opacity=".65">
        <path class="floating-leaf" d="M1050 116q-25-3-31 16 24 11 31-16Z"/>
        <path class="floating-leaf second" d="M1100 210q-28-3-33 18 24 10 33-18Z"/>
      </g>
    </svg>
    <svg v-else-if="theme==='kawaii'" viewBox="0 0 1200 360">
      <g fill="#e8b6d5" opacity=".34">
        <circle cx="105" cy="75" r="45"/>
        <circle cx="1055" cy="225" r="65"/>
        <circle cx="1110" cy="55" r="15"/>
        <circle cx="390" cy="290" r="25"/>
      </g>
      <g fill="#b9b8e9" opacity=".5" class="clouds">
        <path d="m155 150 7 15 16 2-12 11 3 16-14-8-14 8 3-16-12-11 16-2Z"/>
        <path d="m1010 100 8 18 19 2-14 13 3 19-16-9-17 9 4-19-14-13 19-2Z"/>
      </g>
    </svg>
    <svg v-else-if="theme==='cosmic'" viewBox="0 0 1200 360">
      <g fill="#ac92d7" opacity=".3">
        <circle cx="1050" cy="120" r="77"/>
        <ellipse cx="1050" cy="120" rx="113" ry="15" transform="rotate(-20 1050 120)" fill="none" stroke="#ac92d7" stroke-width="4"/>
      </g>
      <g fill="#c2b5ef" class="clouds">
        <circle cx="80" cy="90" r="3"/>
        <circle cx="130" cy="185" r="2"/>
        <circle cx="970" cy="35" r="3"/>
        <circle cx="1150" cy="255" r="4"/>
        <circle cx="560" cy="70" r="2"/>
      </g>
    </svg>
  </div>
</template>
