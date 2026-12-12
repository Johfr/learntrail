<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref, nextTick, useId } from 'vue';
import AppIcon from './AppIcon.vue';
const props = withDefaults(defineProps<{
    title: string;
    subtitle?: string;
    side?: 'left' | 'right' | 'center';
    wide?: boolean;
    fixedContent?: boolean;
    dismissible?: boolean;
    alert?: boolean;
}>(), { side: 'center', wide: false, dismissible: true });
const emit = defineEmits<{
    close: [reason: 'button' | 'overlay' | 'escape'];
}>();
const dialog = ref<HTMLDialogElement>();
const titleId = useId();
const descriptionId = `${titleId}-description`;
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
        requestClose('overlay');
}
function requestClose(reason: 'button' | 'overlay' | 'escape') {
    if (props.dismissible) emit('close', reason);
}
</script>
<template>
  <Teleport to="body">
    <dialog ref="dialog" class="modal" :class="[props.side,{wide,'fixed-content':fixedContent}]" :role="alert?'alertdialog':undefined" :aria-labelledby="titleId" :aria-describedby="subtitle?descriptionId:undefined" @cancel.prevent="requestClose('escape')" @click="outside">
      <section class="modal-inner">
        <header class="modal-header">
          <div>
            <h2 :id="titleId">
              {{title}}
            </h2>
            <p v-if="subtitle" :id="descriptionId" class="muted">
              {{subtitle}}
            </p>
          </div>
          <button v-if="dismissible" class="icon-btn" aria-label="Fermer" @click="requestClose('button')">
            <AppIcon name="cross"/>
          </button>
        </header>
        <div v-if="fixedContent" class="modal-body">
          <slot/>
        </div>
        <slot v-else/>
      </section>
    </dialog>
  </Teleport>
</template>
<style scoped>
.modal[role=alertdialog] {
  width: min(88vw,400px);
}
.modal[role=alertdialog]::backdrop {
  background: #15271f26;
  backdrop-filter: none;
}
.modal.fixed-content {
  overflow: hidden;
}
.modal.fixed-content.center {
  height: min(760px,92dvh);
}
.fixed-content .modal-inner {
  height: 100%;
  min-height: 0;
}
.fixed-content .modal-header {
  flex-shrink: 0;
}
.modal-body {
  flex: 1;
  min-height: 0;
}
</style>
