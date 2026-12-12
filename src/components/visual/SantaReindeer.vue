<script setup lang="ts">
import SantaDust from './SantaDust.vue';
defineProps<{ leader: boolean; animated: boolean }>();
</script>

<template>
  <div class="reindeer-motion" :class="{animated}">
    <SantaDust class="reindeer-dust" :animated="animated"/>
    <!-- Animate HTML wrappers so the SVG drawings themselves remain static. -->
    <div class="reindeer-leg reindeer-leg-front">
      <svg viewBox="-44 -48 80 80">
        <path d="M-12 5-17 20-25 23"/>
      </svg>
    </div>
    <div class="reindeer-leg reindeer-leg-back">
      <svg viewBox="-44 -48 80 80">
        <path d="M10 5 18 18h10"/>
      </svg>
    </div>
    <svg class="reindeer-body" viewBox="-44 -48 80 80">
      <path d="M17-3l9-7" fill="none" stroke="#a77b51" stroke-width="3" stroke-linecap="round"/>
      <path d="M-22-25-24-41m0 8-7-4m7 0 5-5M-15-24-13-37m-1 5 6-4" fill="none" stroke="#e1c995" stroke-width="2" stroke-linecap="round"/>
      <ellipse rx="20" ry="10" fill="#98613e"/>
      <path d="M-17 3-27-17l10-6 10 24Z" fill="#ac764d"/>
      <ellipse cx="-24" cy="-20" rx="11" ry="7" fill="#b98457"/>
      <path d="m-19-24 7-8-1 10Z" fill="#b98457"/>
      <circle cx="-27" cy="-22" r="1.3" fill="#2e2925"/>
      <circle v-if="leader" cx="-35" cy="-19" r="6" fill="#ff5454" opacity=".25"/>
      <circle class="santa-nose" :class="{'santa-red-nose':leader}" cx="-35" cy="-19" :r="leader?3:2" :fill="leader?'#ff4b4b':'#4b322a'"/>
      <path d="M-17-7 0 7 11-7" fill="none" stroke="#bd3342" stroke-width="2"/>
    </svg>
  </div>
</template>

<style scoped>
.reindeer-motion {
  position: relative;
  width: 100%;
  height: 100%;
}
.reindeer-body,.reindeer-leg {
  position: absolute;
  inset: 0;
}
.reindeer-body,.reindeer-leg svg {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}
.reindeer-leg path {
  fill: none;
  stroke: #a77b51;
  stroke-width: 3;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.reindeer-leg-front { transform-origin: 40% 66.25%; }
.reindeer-leg-back { transform-origin: 67.5% 66.25%; }
.reindeer-dust {
  left: 20%;
  top: 84%;
  width: 80%;
  height: 16%;
}
.reindeer-motion.animated {
  animation: reindeer-bob .65s ease-in-out var(--reindeer-delay,0s) infinite;
}
.animated > .reindeer-leg {
  animation: reindeer-stride .28s ease-in-out var(--reindeer-delay,0s) infinite alternate;
}
.animated > .reindeer-leg-back { animation-direction: alternate-reverse; }
@keyframes reindeer-bob {
  0%,100% { transform: translate(-2%,9%) rotate(-3deg); }
  50% { transform: translate(2%,-9%) rotate(3deg); }
}
@keyframes reindeer-stride {
  from { transform: rotate(-42deg); }
  to { transform: rotate(42deg); }
}
</style>
