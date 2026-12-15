import type { RouteRecordRaw } from 'vue-router'

export default [
  { path: 'tarifas', name: 'admin-tarifas', component: () => import('../../views/administracion/VistaTarifas.vue') },
  { path: 'tarifas/nueva', name: 'admin-tarifa-nueva', component: () => import('../../components/administracion/FormularioTarifa.vue') },
  { path: 'tarifas/:vueloId(\\d+)/:id(\\d+)/editar', name: 'admin-tarifa-editar', component: () => import('../../components/administracion/FormularioTarifa.vue') },
] satisfies RouteRecordRaw[]
