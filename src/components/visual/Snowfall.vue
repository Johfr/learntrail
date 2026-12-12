<script setup lang="ts">
withDefaults(defineProps<{ animated?: boolean; paused?: boolean }>(), { animated: true, paused: false });

// Fixed variations keep the snowfall gentle without timers or per-frame JavaScript.
const flakes = Array.from({ length: 20 }, (_, index) => ({
    left: 1 + index * 37 % 98,
    size: 2 + index % 3,
    duration: 14 + index % 7,
    delay: -index * 1.37,
    drift: (index % 2 ? 1 : -1) * (12 + index % 5 * 6),
    opacity: .35 + index % 4 * .12,
}));
</script>

<template>
  <div class="winter-snow" :class="{animated,'motion-paused':paused}" aria-hidden="true">
    <span
      v-for="(flake,index) in flakes"
      :key="index"
      class="snow-flake"
      :style="{
        left:`${flake.left}%`,
        width:`${flake.size}px`,
        height:`${flake.size}px`,
        '--snow-duration':`${flake.duration}s`,
        '--snow-delay':`${flake.delay}s`,
        '--snow-drift':`${flake.drift}px`,
        '--snow-opacity':flake.opacity,
      }"
    />
  </div>
</template>

<style scoped>
.winter-snow {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 4;
}
.snow-flake {
  position: absolute;
  top: -10px;
  border-radius: 50%;
  background: var(--winter-snow,#f6fbff);
  opacity: 0;
}
.animated .snow-flake {
  animation: snowfall var(--snow-duration) linear var(--snow-delay) infinite;
}
@keyframes snowfall {
  0% { transform: translate3d(0,-12px,0); opacity: 0; }
  8%,85% { opacity: var(--snow-opacity); }
  25% { transform: translate3d(var(--snow-drift),calc(var(--scene-height,340px)*.25),0); }
  50% { transform: translate3d(calc(var(--snow-drift)*.35),calc(var(--scene-height,340px)*.5),0); }
  75% { transform: translate3d(calc(var(--snow-drift)*1.15),calc(var(--scene-height,340px)*.75),0); }
  100% { transform: translate3d(var(--snow-drift),calc(var(--scene-height,340px) + 20px),0); opacity: 0; }
}
</style>
