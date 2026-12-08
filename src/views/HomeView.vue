<script setup lang="ts">
import { computed, ref, onBeforeUnmount } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useWorkspaceStore } from '../stores/workspace';
import type { ProjectDraft } from '../types/planner';
import ModalDialog from '../components/common/ModalDialog.vue';
import ProjectForm from '../components/planner/ProjectForm.vue';
import AppIcon from '../components/common/AppIcon.vue';
import Mascot from '../components/visual/Mascot.vue';
const store = useWorkspaceStore(), route = useRoute(), router = useRouter();
const busy = ref(false), progress = ref(0), error = ref('');
let timer: ReturnType<typeof setInterval> | undefined;
const signup = computed(() => route.query.inscription === '1');
function open() {
    router.push({ path: '/', query: { inscription: '1' } });
}
function close() {
    if (!busy.value)
        router.replace({ path: '/' });
}
function create(draft: ProjectDraft, nickname: string) {
    try {
        if (!store.profile)
            store.register(nickname);
        const id = store.createProject(draft);
        busy.value = true;
        progress.value = 15;
        timer = setInterval(() => {
            progress.value = Math.min(100, progress.value + 17);
            if (progress.value === 100) {
                clearInterval(timer);
                busy.value = false;
                router.replace({ name: 'project', params: { id } });
            }
        }, 90);
    }
    catch (e) {
        error.value = e instanceof Error ? e.message : 'Création impossible.';
    }
}
onBeforeUnmount(() => clearInterval(timer));
const demo = Array.from({ length: 28 }, (_, i) => i);
</script>
<template>
  <main class="home shell">
    <section class="hero">
      <div class="hero-copy">
        <span class="eyebrow">
          <span class="status-dot"/>
          TON RYTHME, TON CHEMIN.
        </span>
        <h1>
          Un petit pas.
          <br/>
          <em>
            Chaque jour.
          </em>
        </h1>
        <p>
          Transforme tes ambitions en habitudes visibles. Organise tes apprentissages, personnalise ton calendrier et savoure chaque progrès.
        </p>
        <div class="hero-actions">
          <button class="btn primary large" @click="open">
            {{store.profile?'Nouveau tableau':'Créer mon premier tableau'}}
            <AppIcon name="arrow"/>
          </button>
          <RouterLink v-if="store.profile" to="/espace" class="btn subtle large">
            Mon espace
          </RouterLink>
        </div>
        <div class="hero-note">
          <AppIcon name="check" :size="16"/>
          Gratuit · Privé sur cet appareil · À ton image
        </div>
      </div>
      <div class="hero-art">
        <div class="demo-board">
          <div class="demo-header">
            <div>
              <small>
                MON PARCOURS
              </small>
              <h3>
                Petits progrès, grands projets.
              </h3>
            </div>
            <span class="demo-badge">
              ✦ 4 semaines
            </span>
          </div>
          <div class="demo-days">
            <span v-for="(d,index) in ['L','M','M','J','V','S','D']" :key="index">
              {{d}}
            </span>
          </div>
          <div class="demo-grid">
            <div v-for="i in demo" :key="i" class="demo-cell">
              <span>
                {{i+1}}
              </span>
              <div>
                <i :class="i%4!==0?'paint-'+i%4:''">
                  <AppIcon v-if="i%4!==0" :name="['plus','triangle','diamond','square'][i%4]" :size="13"/>
                </i>
                <i :class="i%3===0?'paint-'+(i%4):''"/>
              </div>
            </div>
          </div>
          <div class="demo-footer">
            <span>
              <i/>
              Théorie
            </span>
            <span>
              <i/>
              Pratique
            </span>
            <span>
              <i/>
              Lecture
            </span>
          </div>
        </div>
        <Mascot kind="bear" class="hero-mascot"/>
      </div>
    </section>
    <section class="features">
      <article>
        <span class="feature-icon">
          <AppIcon name="calendar"/>
        </span>
        <h3>
          Un calendrier qui te ressemble
        </h3>
        <p>
          Choisis ta période, tes matières et tes moments de la journée.
        </p>
      </article>
      <article>
        <span class="feature-icon peach">
          <AppIcon name="palette"/>
        </span>
        <h3>
          Une identité à inventer
        </h3>
        <p>
          Des thèmes illustrés, des couleurs et un petit compagnon.
        </p>
      </article>
      <article>
        <span class="feature-icon lilac">
          <AppIcon name="check"/>
        </span>
        <h3>
          Des progrès qui restent
        </h3>
        <p>
          Chaque action est sauvegardée localement, sans compte distant.
        </p>
      </article>
    </section>
  </main>
  <ModalDialog v-if="signup" :title="busy?'Ton aventure commence…':store.profile?'Nouveau tableau':'Bienvenue sur Learntrail !'" :subtitle="busy?'Nous créons votre tableau.':'Quelques détails pour démarrer.'" @close="close">
    <div v-if="busy" class="creation">
      <Mascot kind="bear"/>
      <progress :value="progress" max="100"/>
      <p>
        {{progress}} %
      </p>
    </div>
    <ProjectForm v-else :register="!store.profile" @submit="create"/>
    <p v-if="error" role="alert">
      {{error}}
    </p>
  </ModalDialog>
</template>
