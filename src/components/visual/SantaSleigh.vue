<script setup lang="ts">
import SantaReindeer from './SantaReindeer.vue';
import SantaDust from './SantaDust.vue';
withDefaults(defineProps<{ animated?: boolean; paused?: boolean }>(), { animated: true, paused: false });

// Rufus leads four pairs. The whole illustration moves as one composited element.
const reindeer = [
    { id: 'rufus', x: 42, y: 67, scale: 1, leader: true },
    ...Array.from({ length: 8 }, (_, index) => ({
        id: `reindeer-${index + 1}`,
        x: 144 + Math.floor(index / 2) * 94,
        y: index % 2 ? 86 : 44,
        scale: index % 2 ? 1 : .86,
        leader: false,
    })),
];
</script>

<template>
  <div class="santa-flight" :class="{animated,'motion-paused':paused}" aria-hidden="true">
    <SantaDust class="sleigh-dust" :animated="animated"/>
    <svg class="santa-illustration" viewBox="0 0 640 160">
      <g fill="none" stroke="#d5ba83" stroke-width="1.5" stroke-linecap="round">
        <path d="M60 75Q290 62 535 86M60 75Q290 108 535 90"/>
        <path v-for="deer in reindeer.slice(1)" :key="deer.id" :d="`M${deer.x+12} ${deer.y+3}l12 ${deer.y<60?20:-8}`"/>
      </g>
      <g class="santa-sleigh" transform="translate(548 78)">
        <path d="M29 4q-9-24 10-35l6 9q28-1 28 24v24H32Z" fill="#b88a49"/>
        <path d="M-17 17q-7-30 10-31 16-2 23 30v14h-33Z" fill="#cc3344"/>
        <circle cx="-6" cy="-20" r="10" fill="#efc29e"/>
        <path d="M-15-21q-4 18 9 20 12-6 10-16-9 5-19-4Z" fill="#fff7e9"/>
        <path d="M-17-27q5-22 25-16l-8 17Z" fill="#df4050"/>
        <path d="m-18-27 21 1" stroke="#fff7e9" stroke-width="5" stroke-linecap="round"/>
        <circle cx="8" cy="-43" r="4" fill="#fff7e9"/>
        <path d="M-14 3-24 8" stroke="#cc3344" stroke-width="8" stroke-linecap="round"/>
        <circle cx="-25" cy="8" r="4" fill="#fff7e9"/>
        <path d="M-16 15H15" stroke="#3e3030" stroke-width="5"/>
        <path d="M-28 15q16 13 68 7l27-19q10 30-10 36H-1q-18-3-27-24Z" fill="#a82237"/>
        <path d="M-28 15q16 13 68 7l27-19" fill="none" stroke="#edc981" stroke-width="3" stroke-linecap="round"/>
        <path d="M-26 39q-12-1-12-10m0 10h99q17 0 22-10M-8 36v9m50-9v9" fill="none" stroke="#edc981" stroke-width="3" stroke-linecap="round"/>
      </g>
    </svg>
    <div
      v-for="(deer,index) in reindeer"
      :key="deer.id"
      class="santa-reindeer"
      :class="{'santa-reindeer-leader':deer.leader}"
      :data-reindeer="deer.id"
      :style="{
        left:`${(deer.x-44*deer.scale)/640*100}%`,
        top:`${(deer.y-48*deer.scale)/160*100}%`,
        width:`${80*deer.scale/640*100}%`,
        height:`${80*deer.scale/160*100}%`,
        '--reindeer-delay':`${-index*.19}s`,
      }"
    >
      <SantaReindeer :leader="deer.leader" :animated="animated"/>
    </div>
  </div>
</template>

<style scoped>
.santa-flight {
  --santa-width: calc(clamp(280px,28vw,440px) / 3);
  position: absolute;
  top: 0;
  left: 0;
  width: var(--santa-width);
  aspect-ratio: 4 / 1;
  pointer-events: none;
  z-index: 0;
  transform: translate3d(var(--scene-width,100vw),0,0);
}
.santa-illustration {
  display: block;
  width: 100%;
  height: 100%;
}
.santa-reindeer {
  position: absolute;
}
.sleigh-dust {
  left: 82%;
  top: 76%;
  width: 18%;
  height: 18%;
}
.santa-flight.animated {
  /* 28 seconds of flight, then 12 seconds offscreen before the next passage. */
  animation: santa-crossing 40s linear -4s infinite;
}
@keyframes santa-crossing {
  /* A single gentle slope follows the sketch all the way to the upper left edge. */
  0% { transform: translate3d(var(--scene-width,100vw),calc(var(--scene-height,340px)*.84),0) rotate(8deg); }
  70%,100% { transform: translate3d(calc(-1*var(--santa-width)),calc(var(--scene-height,340px)*.12),0) rotate(8deg); }
}
</style>
