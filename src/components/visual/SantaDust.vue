<script setup lang="ts">
defineProps<{ animated: boolean }>();
</script>

<template>
  <div class="santa-dust" :class="{animated}" aria-hidden="true">
    <span
      v-for="index in 3"
      :key="index"
      class="dust-puff"
      :style="{left:`${(index-1)*35}%`,'--dust-delay':`calc(var(--reindeer-delay,0s) - ${index*.31}s)`}"
    />
  </div>
</template>

<style scoped>
.santa-dust {
  position: absolute;
  pointer-events: none;
}
.dust-puff {
  position: absolute;
  top: 0;
  width: clamp(1px,20%,3px);
  aspect-ratio: 1;
  border-radius: 50%;
  background: radial-gradient(circle,#fff6db 0%,#e0eaf0 30%,transparent 72%);
  opacity: 0;
}
.animated > .dust-puff {
  animation: santa-dust-drift 1.1s ease-out var(--dust-delay) infinite;
}
@keyframes santa-dust-drift {
  0% { transform: translate3d(0,0,0) scale(.5); opacity: 0; }
  15% { opacity: .5; }
  65% { opacity: .2; }
  100% { transform: translate3d(350%,100%,0) scale(1.8); opacity: 0; }
}
</style>
