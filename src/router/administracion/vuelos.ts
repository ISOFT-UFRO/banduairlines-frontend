import type { RouteRecordRaw } from 'vue-router'

export default [
  { path: 'vuelos', name: 'admin-vuelos', component: () => import('../../views/administracion/VistaVuelos.vue') },
  { path: 'vuelos/nuevo', name: 'admin-vuelo-nuevo', component: () => import('../../views/administracion/FormularioVuelo.vue') },
  { path: 'vuelos/:id(\\d+)', name: 'admin-vuelo-detalle', component: () => import('../../views/administracion/DetalleVuelo.vue') },
  { path: 'vuelos/:id(\\d+)/editar', name: 'admin-vuelo-editar', component: () => import('../../views/administracion/FormularioVuelo.vue') },
] satisfies RouteRecordRaw[]
