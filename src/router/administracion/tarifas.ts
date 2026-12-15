import type { RouteRecordRaw } from 'vue-router'

export default [
  { path: 'tarifas', name: 'admin-tarifas', component: () => import('../views/VistaTarifas.vue') },
  { path: 'tarifas/nueva', name: 'admin-tarifa-nueva', component: () => import('../views/FormularioTarifa.vue') },
  { path: 'tarifas/:vueloId(\\d+)/:id(\\d+)/editar', name: 'admin-tarifa-editar', component: () => import('../views/FormularioTarifa.vue') },
] satisfies RouteRecordRaw[]
