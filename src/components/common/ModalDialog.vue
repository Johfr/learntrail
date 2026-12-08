<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref, nextTick } from 'vue';
import AppIcon from './AppIcon.vue';
const props = withDefaults(defineProps<{
    title: string;
    subtitle?: string;
    side?: 'left' | 'right' | 'center';
    wide?: boolean;
}>(), { side: 'center', wide: false });
const emit = defineEmits<{
    close: [
    ];
}>();
const dialog = ref<HTMLDialogElement>();
let previous: HTMLElement | null = null;
onMounted(async () => {
    previous = document.activeElement as HTMLElement;
    await nextTick();
    dialog.value?.showModal();
});
onBeforeUnmount(() => {
    dialog.value?.close();
    previous?.focus();
});
function outside(e: MouseEvent) {
    if (e.target === dialog.value)
        emit('close');
}
</script>
<template>
  <Teleport to="body">
    <dialog ref="dialog" class="modal" :class="[props.side,{wide}]" aria-labelledby="dialog-title" @cancel.prevent="emit('close')" @click="outside">
      <section class="modal-inner">
        <header class="modal-header">
          <div>
            <h2 id="dialog-title">
              {{title}}
            </h2>
            <p v-if="subtitle" class="muted">
              {{subtitle}}
            </p>
          </div>
          <button class="icon-btn" aria-label="Fermer" @click="emit('close')">
            <AppIcon name="cross"/>
          </button>
        </header>
        <slot/>
      </section>
    </dialog>
  </Teleport>
</template>
