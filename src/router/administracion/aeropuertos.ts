import type { RouteRecordRaw } from 'vue-router'

export default [
  { path: 'aeropuertos', name: 'admin-aeropuertos', component: () => import('../../views/administracion/VistaAeropuertos.vue') },
  { path: 'aeropuertos/nuevo', name: 'admin-aeropuerto-nuevo', component: () => import('../../views/administracion/FormularioAeropuerto.vue') },
  { path: 'aeropuertos/:id(\\d+)', name: 'admin-aeropuerto-detalle', component: () => import('../../views/administracion/VistaAeropuerto.vue') },
  { path: 'aeropuertos/:id(\\d+)/editar', name: 'admin-aeropuerto-editar', component: () => import('../../views/administracion/FormularioAeropuerto.vue') },
] satisfies RouteRecordRaw[]
