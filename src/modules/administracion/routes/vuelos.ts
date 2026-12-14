import type { RouteRecordRaw } from 'vue-router'

export default [
  { path: 'vuelos', name: 'admin-vuelos', component: () => import('../views/VistaVuelos.vue') },
  { path: 'vuelos/nuevo', name: 'admin-vuelo-nuevo', component: () => import('../views/FormularioVuelo.vue') },
  { path: 'vuelos/:id(\\d+)', name: 'admin-vuelo-detalle', component: () => import('../views/DetalleVuelo.vue') },
  { path: 'vuelos/:id(\\d+)/editar', name: 'admin-vuelo-editar', component: () => import('../views/FormularioVuelo.vue') },
] satisfies RouteRecordRaw[]
