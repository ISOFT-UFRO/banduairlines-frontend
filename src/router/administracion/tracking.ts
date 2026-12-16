import type { RouteRecordRaw } from 'vue-router'

// Abre la pantalla de Tracking dentro del marco de Administración para conservar el menú.
export default [
  { path: 'tracking', name: 'admin-tracking', component: () => import('../../views/tracking/VistaOperaciones.vue') },
] satisfies RouteRecordRaw[]
