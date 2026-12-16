import type { RouteRecordRaw } from 'vue-router'

export default [
  { path: 'configuracion', name: 'admin-configuracion', component: () => import('../../views/administracion/VistaConfiguracion.vue') },
  { path: 'configuracion/tipos', name: 'admin-tipos', component: () => import('../../views/administracion/VistaConfiguracion.vue') },
] satisfies RouteRecordRaw[]
