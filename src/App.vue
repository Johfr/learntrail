<script setup lang="ts">
import { watchEffect } from 'vue';
import { useWorkspaceStore } from './stores/workspace';
import AppNavbar from './components/layout/AppNavbar.vue';
const store = useWorkspaceStore();
void store.init();
function recover() {
    if (window.confirm('Effacer les données locales existantes ?'))
        void store.resetWorkspace();
}
watchEffect(() => {
    document.documentElement.dataset.mode = store.dark ? 'dark' : 'light';
});
</script>
<template>
  <AppNavbar v-if="store.ready"/>
  <div v-if="store.error" class="storage-alert" role="alert">
    {{store.error}}
    <button class="text-btn" @click="store.exportData">
      Exporter
    </button>
    <button v-if="store.blocked" class="text-btn" @click="recover">
      Réinitialiser
    </button>
    <button v-if="!store.blocked" class="text-btn" @click="store.persist">
      Réessayer
    </button>
  </div>
  <RouterView v-if="store.ready" v-slot="{Component,route}">
    <Transition name="page" mode="out-in">
      <component :is="Component" :key="route.name"/>
    </Transition>
  </RouterView>
</template>
