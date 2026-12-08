import { createRouter, createWebHistory } from 'vue-router';
import HomeView from './views/HomeView.vue';
import DashboardView from './views/DashboardView.vue';
import ProjectView from './views/ProjectView.vue';
export const router = createRouter({ history: createWebHistory(import.meta.env.BASE_URL), routes: [{ path: '/', name: 'home', component: HomeView }, { path: '/espace', name: 'dashboard', component: DashboardView }, { path: '/projet/:id', name: 'project', component: ProjectView, props: true }, { path: '/:pathMatch(.*)*', redirect: '/' }], scrollBehavior: () => ({ top: 0 }) });
