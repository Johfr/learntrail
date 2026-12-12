<script setup lang="ts">
import { useWorkspaceStore } from '../../stores/workspace';
import { useRoute } from 'vue-router';
import AppIcon from '../common/AppIcon.vue';
import AnimationMenu from './AnimationMenu.vue';
const store = useWorkspaceStore(), route = useRoute();
</script>
<template>
  <header class="navbar">
    <RouterLink to="/" class="brand">
      <span class="brand-mark">
        <AppIcon name="leaf" :size="23"/>
      </span>
      learn
      <span>
        trail.
      </span>
    </RouterLink>
    <nav>
      <RouterLink v-if="store.profile" to="/espace" class="nav-link">
        <AppIcon name="user" :size="17"/>
        <span>
          Mon espace
        </span>
      </RouterLink>
      <AnimationMenu/>
      <button class="icon-btn" :aria-label="store.dark?'Activer le mode jour':'Activer le mode nuit'" @click="store.toggleDark">
        <AppIcon :name="store.dark?'sun':'moon'"/>
      </button>
      <RouterLink v-if="!store.profile" :to="{path:'/',query:{inscription:'1'}}" class="btn primary">
        S'inscrire
      </RouterLink>
      <span v-else-if="route.name==='project'" class="profile-chip">
        {{store.profile.nickname.slice(0,1).toUpperCase()}}
      </span>
    </nav>
  </header>
</template>
