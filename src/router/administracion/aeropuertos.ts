import type { RouteRecordRaw } from 'vue-router'

export default [
  { path: 'aeropuertos', name: 'admin-aeropuertos', component: () => import('../../views/administracion/VistaAeropuertos.vue') },
  { path: 'aeropuertos/nuevo', name: 'admin-aeropuerto-nuevo', component: () => import('../../components/administracion/FormularioAeropuerto.vue') },
  { path: 'aeropuertos/:id(\\d+)', name: 'admin-aeropuerto-detalle', component: () => import('../../views/administracion/VistaAeropuerto.vue') },
] satisfies RouteRecordRaw[]
