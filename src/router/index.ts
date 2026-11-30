import { createRouter, createWebHistory } from 'vue-router'
import CalculatorHome from '../views/CalculatorHome.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'Home',
      component: CalculatorHome,
    },
    {
      path: '/auth/callback',
      name: 'AuthCallback',
      component: () => import('../views/AuthCallback.vue'),
    },
    {
      path: '/auth/error',
      name: 'AuthError',
      component: () => import('../views/AuthError.vue'),
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/',
    },
  ],
})

export default router