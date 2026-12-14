import type { RouteRecordRaw } from 'vue-router'

export default [
  { path: 'servicios', name: 'admin-servicios', component: () => import('../views/VistaServicios.vue') },
  { path: 'servicios/nuevo', name: 'admin-servicios-nuevo', component: () => import('../views/FormularioServicio.vue') },
  { path: 'servicios/:id(\\d+)/editar', name: 'admin-servicios-editar', component: () => import('../views/FormularioServicio.vue') },
] satisfies RouteRecordRaw[]
