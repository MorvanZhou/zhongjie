import { createRouter, createWebHistory } from 'vue-router'
import ProfileView from './views/ProfileView.vue'
import ResearchView from './views/ResearchView.vue'
import RecommendationsView from './views/RecommendationsView.vue'
import DecisionView from './views/DecisionView.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/profile' },
    { path: '/profile', name: 'profile', component: ProfileView },
    { path: '/research', name: 'research', component: ResearchView },
    { path: '/recommendations', name: 'recommendations', component: RecommendationsView },
    { path: '/decision', name: 'decision', component: DecisionView },
  ],
})

export default router
