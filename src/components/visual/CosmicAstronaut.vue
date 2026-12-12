<script setup lang="ts">
withDefaults(defineProps<{ animated?: boolean; paused?: boolean }>(), { animated: true, paused: false });
</script>

<template>
  <div class="cosmic-astronaut" :class="{animated,'motion-paused':paused}" aria-hidden="true">
    <div class="astronaut-spin">
      <!-- Each segment pivots at the preceding segment's endpoint; the belly attachment stays fixed. -->
      <div class="astronaut-tether">
        <div class="tether-segment tether-root">
          <svg viewBox="0 -12 32 24"><path d="M0 0C11-4 21 4 32 0"/></svg>
          <div class="tether-segment tether-middle">
            <svg viewBox="0 -12 32 24"><path d="M0 0C11-4 21 4 32 0"/></svg>
            <div class="tether-segment tether-outward">
              <svg viewBox="0 -12 32 24"><path d="M0 0C11-4 21 4 32 0"/></svg>
              <div class="tether-segment tether-tip">
                <svg viewBox="0 -12 32 24">
                  <path d="M0 0C11-4 21 4 32 0"/>
                  <rect class="tether-connector" x="29" y="-2" width="4" height="4" rx="1"/>
                </svg>
              </div>
            </div>
          </div>
        </div>
      </div>
      <svg class="astronaut-suit" viewBox="0 0 120 144">
        <g stroke="#697792" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="46" y="49" width="38" height="47" rx="8" fill="#acb9cf"/>
          <path d="M44 65Q34 64 29 51l-11 7q6 22 24 27m36-20q12-4 18-17l10 7q-6 23-25 28" fill="#f5f7fb"/>
          <path d="m20 58-4-7q-2-7 4-9 5-2 8 4l3 7m64-4 3-8q3-6 9-3 5 3 1 9l-3 8" fill="#edf2fa"/>
          <path d="M45 91l-6 29-8 12 16 5 10-19 5-21m1-3 6 27 10 13 13-8-10-19-3-15" fill="#f5f7fb"/>
          <path d="m32 129 16 5m29-4 13-8" fill="none" stroke="#a8b7ce" stroke-width="5"/>
          <rect x="39" y="57" width="44" height="40" rx="13" fill="#f5f7fb"/>
          <path d="M75 61q8 17 2 31" fill="none" stroke="#d5deed" stroke-width="5"/>
          <ellipse cx="60" cy="34" rx="24" ry="25" fill="#fafbff"/>
          <ellipse cx="61" cy="33" rx="18" ry="17" fill="#344960" stroke="#d7b982" stroke-width="3"/>
          <path d="M49 29q4-9 14-9" fill="none" stroke="#bfdded" stroke-width="3"/>
          <rect x="51" y="66" width="19" height="12" rx="3" fill="#ccd9eb" stroke-width="1.5"/>
          <path d="M56 70h9" fill="none" stroke="#6e8aa7"/>
          <circle cx="57" cy="75" r="1" fill="#b95a67" stroke="none"/>
          <circle cx="63" cy="75" r="1" fill="#649e9c" stroke="none"/>
          <path d="M41 88h38" fill="none" stroke="#b3bfd3" stroke-width="4"/>
          <circle class="astronaut-tether-port" cx="76" cy="86" r="4" fill="#dbe6f3"/>
        </g>
      </svg>
    </div>
  </div>
</template>

<style scoped>
.cosmic-astronaut {
  --astronaut-size: clamp(72px,7vw,112px);
  --tether-color: #8194b2;
  position: absolute;
  top: 0;
  left: 0;
  z-index: 1;
  width: var(--astronaut-size);
  aspect-ratio: 5 / 6;
  pointer-events: none;
  transform: translate3d(calc(var(--scene-width,100vw)*.55),calc(var(--scene-height,340px)*.36),0);
}
.astronaut-spin { position: relative; width: 100%; height: 100%; transform-origin: 50% 52%; }
.astronaut-suit { position: relative; display: block; width: 100%; height: 100%; }
.astronaut-tether {
  position: absolute;
  /* Port (76,86) in the suit's 120 × 144 viewBox. */
  left: 63.333333%;
  top: 59.722222%;
  width: calc(var(--astronaut-size)*.25);
  height: calc(var(--astronaut-size)*.2);
  transform: translateY(-50%);
}
.tether-segment {
  position: absolute;
  left: 100%;
  top: 0;
  width: 100%;
  height: 100%;
  transform-origin: 0 50%;
  transform: rotate(8deg);
}
.tether-root { left: 0; --tether-delay: 0s; }
.tether-middle { --tether-delay: -1.3s; }
.tether-outward { --tether-delay: -2.6s; }
.tether-tip { --tether-delay: -3.9s; }
.tether-segment svg { display: block; width: 100%; height: 100%; overflow: visible; }
.tether-segment path {
  fill: none;
  stroke: var(--tether-color);
  stroke-width: 1.5;
  vector-effect: non-scaling-stroke;
}
.tether-connector { fill: #8394ae; }
:global(:root[data-mode=dark] .cosmic-astronaut) { --tether-color: #b9c9de; }
.cosmic-astronaut.animated { animation: astronaut-crossing 78s linear -24s infinite; }
.animated > .astronaut-spin { animation: astronaut-tumble 48s linear -11s infinite; }
.animated .tether-segment { animation: tether-wave 7s ease-in-out var(--tether-delay) infinite alternate; }
@keyframes astronaut-crossing {
  0% { transform: translate3d(calc(-2*var(--astronaut-size)),calc(var(--scene-height,340px)*.42),0); }
  25% { transform: translate3d(calc(var(--scene-width,100vw)*.2),calc(var(--scene-height,340px)*.32),0); }
  50% { transform: translate3d(calc(var(--scene-width,100vw)*.48),calc(var(--scene-height,340px)*.44),0); }
  75% { transform: translate3d(calc(var(--scene-width,100vw)*.76),calc(var(--scene-height,340px)*.3),0); }
  100% { transform: translate3d(calc(var(--scene-width,100vw) + var(--astronaut-size)),calc(var(--scene-height,340px)*.38),0); }
}
@keyframes astronaut-tumble {
  from { transform: rotate(-24deg); }
  to { transform: rotate(336deg); }
}
@keyframes tether-wave {
  from { transform: rotate(-8deg); }
  to { transform: rotate(14deg); }
}
</style>
