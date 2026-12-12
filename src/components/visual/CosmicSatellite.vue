<script setup lang="ts">
withDefaults(defineProps<{ animated?: boolean; paused?: boolean }>(), { animated: true, paused: false });
</script>

<template>
  <div class="cosmic-satellite" :class="{animated,'motion-paused':paused}" aria-hidden="true">
    <div class="satellite-attitude">
      <svg viewBox="0 0 150 100">
        <g stroke="#526385" stroke-width="2" stroke-linejoin="round">
          <path d="M45 55h60" fill="none" stroke-width="4"/>
          <rect x="8" y="36" width="40" height="34" rx="3" fill="#718dca"/>
          <rect x="102" y="36" width="40" height="34" rx="3" fill="#718dca"/>
          <path d="M21 37v32m13-32v32m81-32v32m13-32v32M9 47h38m-38 12h38m56-12h38m-38 12h38" fill="none" stroke="#b6c8ed" stroke-width="1"/>
          <rect x="57" y="32" width="36" height="44" rx="7" fill="#dce4ef"/>
          <path d="M63 34v39h9V34" fill="#f1d8a7" stroke="none"/>
          <path d="M75 13v19m0 43v11" fill="none"/>
          <path d="M63 24q12 18 24 0Z" fill="#f4f2e7"/>
          <circle cx="81" cy="46" r="5" fill="#9cb0d4"/>
          <path d="M78 63h9" fill="none" stroke="#8995ae"/>
          <path d="m68 86 7-5 7 5" fill="none"/>
        </g>
      </svg>
      <span class="satellite-beacon"/>
    </div>
  </div>
</template>

<style scoped>
.cosmic-satellite {
  --satellite-width: clamp(64px,6vw,104px);
  position: absolute;
  top: 0;
  left: 0;
  z-index: 1;
  width: var(--satellite-width);
  aspect-ratio: 3 / 2;
  pointer-events: none;
  transform: translate3d(calc(var(--scene-width,100vw)*.16),calc(var(--scene-height,340px)*.16),0);
}
.satellite-attitude { position: relative; width: 100%; height: 100%; }
.satellite-attitude svg { display: block; width: 100%; height: 100%; }
.satellite-beacon {
  position: absolute;
  left: 50%;
  top: 13%;
  width: clamp(3px,.3vw,5px);
  aspect-ratio: 1;
  border: 1px solid #53677d;
  border-radius: 50%;
  background: #42f5a4;
  transform: translate(-50%,-50%);
}
.cosmic-satellite.animated { animation: satellite-crossing 55s linear -12s infinite; }
.animated > .satellite-attitude { animation: satellite-sway 8s ease-in-out infinite alternate; }
.animated .satellite-beacon { animation: satellite-signal 2s ease-in-out infinite; }
@keyframes satellite-crossing {
  0% { transform: translate3d(var(--scene-width,100vw),calc(var(--scene-height,340px)*.14),0); }
  25% { transform: translate3d(calc(var(--scene-width,100vw)*.72),calc(var(--scene-height,340px)*.22),0); }
  50% { transform: translate3d(calc(var(--scene-width,100vw)*.45),calc(var(--scene-height,340px)*.11),0); }
  75% { transform: translate3d(calc(var(--scene-width,100vw)*.18),calc(var(--scene-height,340px)*.2),0); }
  100% { transform: translate3d(calc(-1*var(--satellite-width)),calc(var(--scene-height,340px)*.12),0); }
}
@keyframes satellite-sway {
  from { transform: rotate(-8deg) translateY(-3%); }
  to { transform: rotate(8deg) translateY(3%); }
}
@keyframes satellite-signal {
  0%,60%,100% { opacity: .3; }
  25%,35% { opacity: 1; }
}
</style>
