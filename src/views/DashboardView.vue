<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useWorkspaceStore } from '../stores/workspace';
import { dateLabel } from '../utils/dates';
import { progress } from '../utils/project';
import type { ProjectDraft, Project } from '../types/planner';
import ModalDialog from '../components/common/ModalDialog.vue';
import ProjectForm from '../components/planner/ProjectForm.vue';
import AppIcon from '../components/common/AppIcon.vue';
const store = useWorkspaceStore(), router = useRouter();
const createOpen = ref(false), profileOpen = ref(false), nickname = ref(''), deleting = ref<Project | null>(null), reset = ref(false);
function create(d: ProjectDraft) {
    router.push({ name: 'project', params: { id: store.createProject(d) } });
}
function duplicate(p: Project) {
    const id = store.duplicateProject(p.id);
    if (id)
        router.push({ name: 'project', params: { id } });
}
async function clearProfile() {
    await store.resetWorkspace();
    if (!store.profile) {
        profileOpen.value = false;
        reset.value = false;
        router.push('/');
    }
}
function confirmDelete() {
    if (deleting.value) {
        store.removeProject(deleting.value.id);
        deleting.value = null;
    }
}
function ratio(p: Project) {
    const a = progress(p);
    return a.total ? Math.round(a.filled / a.total * 100) : 0;
}
</script>
<template>
  <main class="shell dashboard">
    <template v-if="store.profile">
      <div class="dashboard-heading">
        <div>
          <span class="eyebrow">
            TON ESPACE PERSONNEL
          </span>
          <h1>
            Bonjour, {{store.profile.nickname}}
            <span class="wave">
              ✳
            </span>
          </h1>
          <p class="muted">
            Tous tes chemins d'apprentissage, au même endroit.
          </p>
        </div>
        <div class="toolbar">
          <button class="btn subtle" @click="nickname=store.profile?.nickname??'';profileOpen=true">
            <AppIcon name="user"/>
            Profil
          </button>
          <button class="btn primary" @click="createOpen=true">
            <AppIcon name="plus"/>
            Nouveau tableau
          </button>
        </div>
      </div>
      <div class="project-cards">
        <article v-for="p in store.projects" :key="p.id" class="project-card" :class="'card-'+p.settings.appearance.theme">
          <RouterLink :to="{name:'project',params:{id:p.id}}" class="project-link">
            <div class="card-top">
              <span class="feature-icon">
                <AppIcon name="calendar"/>
              </span>
              <span class="muted">
                {{p.subjects.length}} matières
              </span>
            </div>
            <h2>
              {{p.title}}
            </h2>
            <p class="muted">
              {{dateLabel(p.start)}} — {{dateLabel(p.end)}}
            </p>
            <div class="progress-line">
              <span>
                Cases complétées
              </span>
              <strong>
                {{ratio(p)}} %
              </strong>
            </div>
            <progress :value="ratio(p)" max="100"/>
          </RouterLink>
          <div class="card-actions">
            <RouterLink :to="{name:'project',params:{id:p.id}}" class="text-btn">
              Ouvrir
              <AppIcon name="arrow" :size="16"/>
            </RouterLink>
            <button class="icon-btn" aria-label="Dupliquer" @click="duplicate(p)">
              <AppIcon name="copy" :size="18"/>
            </button>
            <button class="icon-btn" aria-label="Supprimer" @click="deleting=p">
              <AppIcon name="trash" :size="18"/>
            </button>
          </div>
        </article>
        <button class="new-card" @click="createOpen=true">
          <AppIcon name="plus" :size="30"/>
          <strong>
            Un nouveau projet
          </strong>
          <span>
            Tout commence ici.
          </span>
        </button>
      </div>
      <button class="text-btn export-link" @click="store.exportData">
        <AppIcon name="download"/>
        Exporter mes données JSON
      </button>
    </template>
    <template v-else>
      <h1>
        Ton espace t'attend.
      </h1>
      <RouterLink :to="{path:'/',query:{inscription:'1'}}" class="btn primary">
        Créer mon profil
      </RouterLink>
    </template>
  </main>
  <ModalDialog v-if="createOpen" title="Nouveau tableau" @close="createOpen=false">
    <ProjectForm @submit="create"/>
  </ModalDialog>
  <ModalDialog v-if="profileOpen" title="Mon profil" @close="profileOpen=false;reset=false">
    <form class="stack" @submit.prevent="store.renameProfile(nickname);profileOpen=false">
      <label>
        Pseudo
        <input v-model="nickname" required maxlength="40"/>
      </label>
      <button class="btn primary" type="submit">
        Enregistrer
      </button>
    </form>
    <hr/>
    <p class="muted">
      Ce profil est local à ce navigateur.
    </p>
    <button v-if="!reset" class="btn danger" @click="reset=true">
      Supprimer mon espace
    </button>
    <div v-else class="stack">
      <p>
        Supprimer le profil et tous les tableaux de cet appareil ? Cette action est définitive.
      </p>
      <button class="btn danger" @click="clearProfile">
        Confirmer la suppression
      </button>
      <button class="btn subtle" @click="reset=false">
        Annuler
      </button>
    </div>
  </ModalDialog>
  <ModalDialog v-if="deleting" title="Supprimer le tableau ?" @close="deleting=null">
    <p>
      « {{deleting.title}} » et son suivi seront supprimés définitivement.
    </p>
    <div class="toolbar">
      <button class="btn subtle" @click="deleting=null">
        Annuler
      </button>
      <button class="btn danger" @click="confirmDelete">
        Supprimer
      </button>
    </div>
  </ModalDialog>
</template>
