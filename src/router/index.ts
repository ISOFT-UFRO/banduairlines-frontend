import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'

const modulos = import.meta.glob<RouteRecordRaw[]>('./*/routes.{ts,js}', {
  eager: true,
  import: 'default',
})

const routes: RouteRecordRaw[] = Object.values(modulos).flat()

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

export default router
