import { createRouter, createWebHistory } from 'vue-router'
import Map from '@/views/index.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'map',
      component: Map,
    },
  ],
})

export default router
