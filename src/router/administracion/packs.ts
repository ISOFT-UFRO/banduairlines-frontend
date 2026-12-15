import type { RouteRecordRaw } from 'vue-router'

export default [
  { path: 'tarifas/packs', name: 'admin-packs', component: () => import('../views/VistaPacks.vue') },
  { path: 'tarifas/packs/nuevo', name: 'admin-pack-nuevo', component: () => import('../views/FormularioPack.vue') },
  { path: 'tarifas/packs/:id(\\d+)/editar', name: 'admin-pack-editar', component: () => import('../views/FormularioPack.vue') },
] satisfies RouteRecordRaw[]
