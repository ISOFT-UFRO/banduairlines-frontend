import type { RouteRecordRaw } from 'vue-router'

export default [
  { path: 'equipaje', name: 'admin-equipaje', component: () => import('../views/VistaEquipaje.vue') },
] satisfies RouteRecordRaw[]
