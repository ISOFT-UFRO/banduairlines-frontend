import type { RouteRecordRaw } from 'vue-router'

export default [
  { path: 'servicios', name: 'admin-servicios', component: () => import('../../views/administracion/VistaServicios.vue') },
  { path: 'servicios/nuevo', name: 'admin-servicios-nuevo', component: () => import('../../views/administracion/FormularioServicio.vue') },
  { path: 'servicios/:id(\\d+)/editar', name: 'admin-servicios-editar', component: () => import('../../views/administracion/FormularioServicio.vue') },
] satisfies RouteRecordRaw[]
