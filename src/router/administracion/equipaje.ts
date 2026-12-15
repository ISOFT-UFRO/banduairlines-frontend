import type { RouteRecordRaw } from 'vue-router'

export default [
  { path: 'equipaje', name: 'admin-equipaje', component: () => import('../../views/administracion/VistaEquipaje.vue') },
] satisfies RouteRecordRaw[]
