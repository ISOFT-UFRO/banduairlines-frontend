import type { RouteRecordRaw } from 'vue-router'

export default [
  { path: 'tarifas/packs', name: 'admin-packs', component: () => import('../../views/administracion/VistaPacks.vue') },
  { path: 'tarifas/packs/nuevo', name: 'admin-pack-nuevo', component: () => import('../../components/administracion/FormularioPack.vue') },
  { path: 'tarifas/packs/:id(\\d+)/editar', name: 'admin-pack-editar', component: () => import('../../components/administracion/FormularioPack.vue') },
] satisfies RouteRecordRaw[]
