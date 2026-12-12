<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';
import type { ThemeKey } from '../../types/planner';
import { createLeafTrajectory, LEAF_FLIGHT_MS, LEAF_WAVE_MS } from './leafTrajectory';
import { useMotionVisibility } from '../../composables/useMotionVisibility';
import { useWorkspaceStore } from '../../stores/workspace';
import { afterNextPaint, yieldToBrowser } from '../../utils/rendering';
import Snowfall from './Snowfall.vue';
import SantaSleigh from './SantaSleigh.vue';
import CosmicSatellite from './CosmicSatellite.vue';
import CosmicAstronaut from './CosmicAstronaut.vue';
const props = withDefaults(defineProps<{
    theme: ThemeKey;
    animated?: boolean;
    paused?: boolean;
    preparationId?: number;
}>(), { animated: true, preparationId: 0 });
const emit = defineEmits<{
    ready: [theme: ThemeKey, preparationId: number];
    error: [theme: ThemeKey, preparationId: number];
}>();
const store = useWorkspaceStore();
const isWinter = computed(() => props.theme === 'forest-winter');
const isForest = computed(() => props.theme === 'forest' || isWinter.value);

const forestTrees = [
    // Keep each tree's original timing independent of its position in the list.
    { id: 'forest-tree-01', x: 376, y: 345, scale: .48, kind: 'pine', distant: true, swayDuration: 6, swayDelay: 0 },
    { id: 'forest-tree-02', x: 270, y: 276, scale: .4, kind: 'round', distant: true, swayDuration: 7, swayDelay: -1.7 },
    { id: 'forest-tree-04', x: 570, y: 300, scale: .43, kind: 'round', distant: true, swayDuration: 9, swayDelay: -5.1 },
    { id: 'forest-tree-06', x: 870, y: 278, scale: .44, kind: 'round', distant: true, swayDuration: 7, swayDelay: -8.5 },
    { id: 'forest-tree-08', x: 35, y: 345, scale: 1.4, kind: 'pine', swayDuration: 9, swayDelay: -11.9 },
    { id: 'forest-tree-09', x: 150, y: 343, scale: 1.05, kind: 'round', swayDuration: 6, swayDelay: -13.6 },
    { id: 'forest-tree-10', x: 485, y: 337, scale: .72, kind: 'round', subtle: true, swayDuration: 7, swayDelay: -15.3 },
    { id: 'forest-tree-11', x: 735, y: 340, scale: .76, kind: 'pine', subtle: true, swayDuration: 8, swayDelay: -17 },
    { id: 'forest-tree-12', x: 1050, y: 345, scale: 1.12, kind: 'round', swayDuration: 9, swayDelay: -18.7 },
];
const forestBushes = [
    { x: 220, y: 357, scale: .8 },
    { x: 455, y: 355, scale: .9 },
    { x: 620, y: 360, scale: 1.15 },
    { x: 1140, y: 357, scale: 1 },
];
const forestLeaves = [
    { delay: 0, y: -9, scale: .9, tilt: -18, exitAngle: 20 },
    { delay: .07, y: 9, scale: .72, tilt: 22, exitAngle: 15 },
    { delay: .16, y: -3, scale: 1, tilt: -8, exitAngle: 25 },
    { delay: .25, y: 13, scale: .8, tilt: 31, exitAngle: 18 },
    { delay: .33, y: -13, scale: .66, tilt: -27, exitAngle: 23 },
    { delay: .45, y: 4, scale: .86, tilt: 14, exitAngle: 16 },
    { delay: .53, y: -6, scale: .76, tilt: -34, exitAngle: 24 },
    { delay: .64, y: 11, scale: .94, tilt: 19, exitAngle: 19 },
    { delay: .71, y: -11, scale: .7, tilt: 4, exitAngle: 21 },
    { delay: .82, y: 5, scale: .84, tilt: -16, exitAngle: 17 },
    { delay: .91, y: -1, scale: .64, tilt: 27, exitAngle: 26 },
    { delay: 1, y: 14, scale: .92, tilt: -5, exitAngle: 22 },
];
const scene = ref<HTMLElement>();
const canAnimate = useMotionVisibility(scene, () => !props.paused);
const extrasPaused = computed(() => store.isAnimationPaused('extras'));
const sceneSize = ref({ width: 0, height: 0 });
type LeafFlight = typeof forestLeaves[number] & { trajectory: Keyframe[] };
const leafFlights = shallowRef<LeafFlight[]>([]);
const preparing = ref(false);
let preparedSize: { width: number; height: number } | undefined;
const forestTreePositions = computed(() => {
    const { width, height } = sceneSize.value;
    if (!isForest.value || !width) return [];
    const scale = Math.max(width / 1200, height / 360);
    const offsetX = (width - 1200 * scale) / 2;
    const offsetY = height - 360 * scale;
    return forestTrees.map(tree => {
        const size = tree.scale * scale;
        return { ...tree, style: {
            left: `${offsetX + tree.x * scale - 80 * size}px`,
            top: `${offsetY + tree.y * scale - 160 * size}px`,
            width: `${160 * size}px`,
            height: `${170 * size}px`,
        } };
    });
});
const driftDistance = computed(() => {
    const { width, height } = sceneSize.value;
    const scale = isForest.value ? Math.max(width / 1200, height / 360) : Math.min(width / 1200, height / 360);
    return 65 * scale;
});
let observer: ResizeObserver | undefined;
let leafAnimations: Animation[] = [];
let waveTimer: ReturnType<typeof setTimeout> | undefined;
let nextWaveAt = 0;
let remainingWaveMs = LEAF_WAVE_MS;
function stopLeaves() {
    clearTimeout(waveTimer);
    waveTimer = undefined;
    leafAnimations.forEach(animation => animation.cancel());
    leafAnimations = [];
}
function scheduleWave(delay: number) {
    nextWaveAt = performance.now() + delay;
    waveTimer = setTimeout(playWave, delay);
}
function playWave() {
    leafAnimations.forEach(animation => { animation.currentTime = 0; animation.play(); });
    scheduleWave(LEAF_WAVE_MS);
}
function startLeaves() {
    stopLeaves();
    if (preparing.value || !canAnimate.value || !props.animated || extrasPaused.value || !scene.value || !leafFlights.value.length) return;
    const elements = scene.value.querySelectorAll<HTMLElement>('.leaf-flight');
    leafAnimations = leafFlights.value.map((leaf, index) => new Animation(new KeyframeEffect(elements[index], leaf.trajectory, {
        duration: LEAF_FLIGHT_MS, delay: leaf.delay * 1000, fill: 'both',
    }), document.timeline));
    playWave();
}
function updateLeafPause() {
    if (!leafAnimations.length) {
        if (!extrasPaused.value) startLeaves();
        return;
    }
    if (extrasPaused.value) {
        remainingWaveMs = Math.max(0, nextWaveAt - performance.now());
        clearTimeout(waveTimer);
        waveTimer = undefined;
        leafAnimations.forEach(animation => { if (animation.playState === 'running') animation.pause(); });
    } else if (waveTimer === undefined) {
        leafAnimations.forEach(animation => { if (animation.playState === 'paused') animation.play(); });
        scheduleWave(remainingWaveMs);
    }
}
watch([() => props.theme, sceneSize, () => props.preparationId], async ([theme, size, preparationId], _, onCleanup) => {
    const controller = new AbortController();
    const { signal } = controller;
    onCleanup(() => controller.abort());
    stopLeaves();
    preparing.value = true;
    if (!size.width || !size.height) return; // ResizeObserver will restart with actual dimensions.
    try {
        if (theme !== 'forest') {
            leafFlights.value = [];
            preparedSize = undefined;
        } else if (preparedSize?.width !== size.width || preparedSize?.height !== size.height) {
            const flights: LeafFlight[] = [];
            await yieldToBrowser();
            for (const leaf of forestLeaves) {
                const trajectory = await createLeafTrajectory(size.width, size.height, leaf.y, leaf.exitAngle, signal);
                flights.push({ ...leaf, trajectory });
            }
            signal.throwIfAborted();
            leafFlights.value = flights;
            preparedSize = size;
        }
        preparing.value = false;
        await nextTick();
        await afterNextPaint(signal);
        emit('ready', theme, preparationId);
    } catch {
        if (!signal.aborted) {
            preparing.value = false;
            preparedSize = undefined;
            leafFlights.value = [];
            emit('error', theme, preparationId);
        }
    }
}, { immediate: true, flush: 'post' });
watch([canAnimate, () => props.animated, leafFlights, preparing], startLeaves, { flush: 'post' });
watch(extrasPaused, updateLeafPause, { flush: 'post' });
onMounted(() => {
    if (!scene.value) return;
    observer = new ResizeObserver(([entry]) => {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0 && (width !== sceneSize.value.width || height !== sceneSize.value.height)) sceneSize.value = { width, height };
    });
    observer.observe(scene.value);
});
onBeforeUnmount(() => { observer?.disconnect(); stopLeaves(); });
</script>
<template>
  <div ref="scene" class="theme-scene" :class="[isForest?'forest':theme,{'forest-winter':isWinter,animated,'motion-paused':!canAnimate}]" :style="{'--drift-distance':`${driftDistance}px`,'--scene-width':`${sceneSize.width}px`}" aria-hidden="true">
    <svg v-if="isForest" class="forest-orb" viewBox="0 0 100 100">
      <circle class="forest-sun" cx="50" cy="50" r="47" fill="#f5d790" opacity=".5"/>
    </svg>
    <SantaSleigh v-if="isWinter" :animated="animated" :paused="extrasPaused"/>
    <!-- Wide headers keep the full height of the hills instead of cropping away the sky. -->
    <svg v-if="isForest" class="forest-landscape" viewBox="0 0 1200 360" :preserveAspectRatio="sceneSize.width>1440?'none':'xMidYMax slice'">
      <path class="forest-hill-back" d="M0 271Q140 147 310 252T620 235T940 243T1200 214V360H0Z" fill="#9dbf9e" opacity=".42"/>
      <path class="forest-hill-front" d="M0 300Q145 223 335 300T670 282T1000 294T1200 263V360H0Z" fill="#6c9d82" opacity=".27"/>
      <path v-if="isWinter" class="winter-snowbank" d="M0 328Q135 306 290 329T590 326T900 324T1200 321V360H0Z"/>
      <g class="forest-understory">
        <g v-for="bush in forestBushes" :key="bush.x" :transform="`translate(${bush.x} ${bush.y}) scale(${bush.scale})`">
          <path class="forest-bush" d="M-44 0a20 20 0 0 1 30-18 21 21 0 0 1 39-4A18 18 0 0 1 47 0Z"/>
          <path class="forest-grass" d="M-20 0q1-12-5-21M0 0q-1-20 7-30M24 0q1-10 10-15"/>
          <path v-if="isWinter" class="winter-bush-snow" d="M-43-5a20 20 0 0 1 29-13 21 21 0 0 1 39-4 18 18 0 0 1 20 16q-14 6-22 0-13 7-25 0-22 9-41 1Z"/>
        </g>
      </g>
    </svg>
    <svg v-else-if="theme==='kawaii'" viewBox="0 0 1200 360">
      <g fill="#e8b6d5" opacity=".34">
        <circle cx="105" cy="75" r="45"/>
        <circle cx="1055" cy="225" r="65"/>
        <circle cx="1110" cy="55" r="15"/>
        <circle cx="390" cy="290" r="25"/>
      </g>
    </svg>
    <svg v-else-if="theme==='cosmic'" viewBox="0 0 1200 360">
      <g fill="#ac92d7" opacity=".3">
        <circle cx="1050" cy="120" r="77"/>
        <ellipse cx="1050" cy="120" rx="113" ry="15" transform="rotate(-20 1050 120)" fill="none" stroke="#ac92d7" stroke-width="4"/>
      </g>
    </svg>
    <div v-if="theme!=='studio'" class="scene-drift" :class="{'motion-paused':store.isAnimationPaused('decor')}">
      <!-- Keep the clouds at the top when wide screens crop the landscape vertically. -->
      <svg v-if="isForest" class="forest-clouds" viewBox="0 0 1200 360" preserveAspectRatio="xMidYMin slice">
        <g fill="#fff" opacity=".6">
          <path d="M95 85q-13-25 16-28 15-36 45-9 33-10 42 13 23 0 25 24Z"/>
          <path d="M690 68q-12-24 13-27 21-33 47-8 28-10 38 14 25 0 26 21Z"/>
        </g>
      </svg>
      <svg v-else-if="theme==='kawaii'" viewBox="0 0 1200 360">
        <g fill="#b9b8e9" opacity=".5">
          <path d="m155 150 7 15 16 2-12 11 3 16-14-8-14 8 3-16-12-11 16-2Z"/>
          <path d="m1010 100 8 18 19 2-14 13 3 19-16-9-17 9 4-19-14-13 19-2Z"/>
        </g>
      </svg>
      <svg v-else-if="theme==='cosmic'" viewBox="0 0 1200 360">
        <g fill="#c2b5ef">
          <circle cx="80" cy="90" r="3"/><circle cx="130" cy="185" r="2"/>
          <circle cx="970" cy="35" r="3"/><circle cx="1150" cy="255" r="4"/><circle cx="560" cy="70" r="2"/>
        </g>
      </svg>
    </div>
    <CosmicSatellite v-if="theme==='cosmic'" :animated="animated" :paused="extrasPaused"/>
    <CosmicAstronaut v-if="theme==='cosmic'" :animated="animated" :paused="extrasPaused"/>
    <div v-if="isForest" class="forest-trees" :class="{'motion-paused':store.isAnimationPaused('decor')}">
      <div v-for="tree in forestTreePositions" :key="tree.id" class="forest-tree-placement" :class="{distant:tree.distant,subtle:tree.subtle}" :style="tree.style">
        <div class="forest-tree" :class="tree.id" :style="{'--tree-duration':`${tree.swayDuration}s`,'--tree-delay':`${tree.swayDelay}s`}">
          <svg viewBox="-80 -160 160 170">
            <template v-if="tree.kind==='pine'">
              <rect class="tree-trunk" x="-4" y="-42" width="8" height="42" rx="3"/>
              <path class="tree-canopy-pine" d="M0-142-32-91h14l-30 47h20L-45-8H45L28-44h20L18-91h14Z"/>
              <path class="tree-highlight" d="M0-142v134H-45l17-36h-20l30-47h-14Z"/>
              <path v-if="isWinter" class="winter-tree-snow" d="M0-142-26-101q12-8 26-2t26 2ZM-24-81-39-56q18-7 39-2t39 2L24-81q-24 8-48 0ZM-31-37-42-13q19-7 42-2t42 2L31-37q-31 8-62 0Z"/>
            </template>
            <template v-else>
              <path class="tree-branches" d="M0 0v-85m0 38-18-22m18 31 22-25"/>
              <path class="tree-canopy-round" d="M-34-62c-30-2-34-41-10-52-4-25 23-42 42-29 20-18 49-3 47 20 29 1 38 39 12 51 3 22-24 34-42 21-19 14-43 7-49-11Z"/>
              <ellipse class="tree-highlight" cx="-19" cy="-113" rx="21" ry="23"/>
              <path v-if="isWinter" class="winter-tree-snow" d="M-44-114c-4-25 23-42 42-29 20-18 49-3 47 20 12 1 21 8 24 18-11 8-22 8-32 2-12 9-25 9-37 1-16 9-31 6-44-4Z"/>
            </template>
          </svg>
        </div>
      </div>
    </div>
    <Snowfall v-if="isWinter" :animated="animated" :paused="extrasPaused"/>
    <div v-if="theme==='forest'" class="forest-leaves">
      <div
        v-for="(leaf,index) in leafFlights"
        :key="index"
        class="leaf-flight"
        :style="{
          '--leaf-scale':leaf.scale,
          '--leaf-tilt':`${leaf.tilt}deg`,
        }"
      >
        <svg class="wind-leaf" viewBox="0 0 36 28">
          <path d="M33 3Q8 0 2 22q24 11 31-19Z"/>
          <path class="leaf-vein" d="M5 22 27 8"/>
        </svg>
      </div>
    </div>
  </div>
</template>
<style scoped>
.forest {
  --forest-pine: #729b77;
  --forest-round: #8ab084;
  --forest-trunk: #827357;
  --forest-highlight: #b6d19a;
  --forest-understory: #6f9d79;
}
.forest-winter {
  --forest-pine: #377c65;
  --forest-round: #529778;
  --forest-trunk: #69756e;
  --forest-highlight: #93c9af;
  --forest-understory: #72a58c;
  --forest-rim-light: #c5e1e9;
  --forest-tree-opacity: 1;
  --forest-muted-opacity: 1;
  --forest-understory-opacity: .9;
  --winter-snow: #f6fbff;
  --winter-snow-shadow: #c3d9e5;
  --winter-ground: #e6f2f9;
  --winter-hill-back: #c2d9e8;
  --winter-hill-front: #d1e4f0;
  --winter-sun: #f2faff;
}
:global(:root[data-mode=dark] .theme-scene.forest) {
  --forest-pine: #078a31;
  --forest-round: #15993f;
  --forest-trunk: #35543b;
  --forest-highlight: #4ded78;
  --forest-understory: #159641;
  --forest-rim-light: #9ac92f;
  --forest-tree-opacity: .8;
  --forest-muted-opacity: .5;
  --forest-understory-opacity: .8;
}
:global(:root[data-mode=dark] .theme-scene.forest-winter) {
  --forest-pine: #28644f;
  --forest-round: #337b5c;
  --forest-trunk: #526c63;
  --forest-highlight: #7cb79c;
  --forest-understory: #4e8d75;
  --forest-rim-light: #8ebebd;
  --forest-tree-opacity: 1;
  --forest-muted-opacity: 1;
  --forest-understory-opacity: .9;
  --winter-snow: #e5f2fb;
  --winter-snow-shadow: #8eaebf;
  --winter-ground: #a2c2d3;
  --winter-hill-back: #345569;
  --winter-hill-front: #4c7287;
  --winter-sun: #e2f1ff;
}
.forest-orb {
  position: absolute;
  top: 24px;
  left: 78.75%;
  width: clamp(72px,8.333vw,112px);
  height: clamp(72px,8.333vw,112px);
  transform: translateX(-50%);
}
.forest-winter .forest-sun {
  fill: var(--winter-sun);
  stroke: var(--winter-snow-shadow);
  stroke-width: 1;
  opacity: .85;
}
.forest-winter .forest-hill-back {
  fill: var(--winter-hill-back);
  opacity: 1;
}
.forest-winter .forest-hill-front {
  fill: var(--winter-hill-front);
  opacity: 1;
}
/* Explicit layers: transformed flight must stay behind even the untransformed hills. */
.forest-winter .forest-landscape {
  position: absolute;
  inset: 0;
  z-index: 1;
}
.forest-winter .scene-drift { z-index: 2; }
.forest-winter .forest-trees { z-index: 3; }
.winter-snowbank {
  fill: var(--winter-ground);
}
.winter-tree-snow,.winter-bush-snow {
  fill: var(--winter-snow);
  stroke: var(--winter-snow-shadow);
  stroke-width: .8;
  stroke-linejoin: round;
  vector-effect: non-scaling-stroke;
  paint-order: stroke fill;
}
.forest-tree-placement {
  position: absolute;
  opacity: var(--forest-tree-opacity,.62);
}
.forest-tree-placement.distant,
.forest-tree-placement.subtle {
  opacity: var(--forest-muted-opacity,.3);
}
.forest-tree {
  width: 100%;
  height: 100%;
  transform-origin: 50% 94.117647%;
}
.forest.animated .forest-tree {
  animation: forest-sway var(--tree-duration) ease-in-out var(--tree-delay) infinite;
}
.forest-leaves,.forest-trees,.scene-drift {
  position: absolute;
  inset: 0;
}
.leaf-flight {
  position: absolute;
  top: 0;
  left: 0;
  width: calc(clamp(12px, 1.6vw, 26px) * var(--leaf-scale));
  aspect-ratio: 36 / 28;
  opacity: 0;
  transform: translate3d(-100px,-100px,0);
}
.wind-leaf {
  display: block;
  width: 100%;
  height: 100%;
  fill: #7eab79;
  transform-box: fill-box;
  transform: rotate(var(--leaf-tilt));
  transform-origin: center;
}
.leaf-vein {
  fill: none;
  stroke: #dbe8bb;
  stroke-width: 1;
  opacity: .55;
}
.tree-trunk {
  fill: var(--forest-trunk);
}
.tree-branches {
  fill: none;
  stroke: var(--forest-trunk);
  stroke-width: 7;
  stroke-linecap: round;
}
.tree-canopy-pine {
  fill: var(--forest-pine);
}
.tree-canopy-round {
  fill: var(--forest-round);
}
.tree-canopy-pine,.tree-canopy-round,.forest-bush {
  stroke: var(--forest-rim-light,none);
  stroke-width: 1.25;
  stroke-linejoin: round;
  vector-effect: non-scaling-stroke;
}
.tree-highlight {
  fill: var(--forest-highlight);
  opacity: .35;
}
.forest-understory {
  opacity: var(--forest-understory-opacity,.55);
}
.forest-bush {
  fill: var(--forest-understory);
}
.forest-grass {
  fill: none;
  stroke: var(--forest-rim-light,var(--forest-understory));
  stroke-width: 2;
  stroke-linecap: round;
}
@keyframes forest-sway {
  0%,100% {
    transform: rotate(-2.6deg);
  }
  50% {
    transform: rotate(3.6deg);
  }
}
@media (prefers-reduced-motion: reduce) {
  .forest.animated .forest-tree {
    animation: none;
  }
}
</style>
