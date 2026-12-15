import type { RouteRecordRaw } from 'vue-router'

export default [
  { path: 'aeropuertos', name: 'admin-aeropuertos', component: () => import('../views/VistaAeropuertos.vue') },
  { path: 'aeropuertos/nuevo', name: 'admin-aeropuerto-nuevo', component: () => import('../views/FormularioAeropuerto.vue') },
  { path: 'aeropuertos/:id(\\d+)', name: 'admin-aeropuerto-detalle', component: () => import('../views/VistaAeropuerto.vue') },
] satisfies RouteRecordRaw[]
