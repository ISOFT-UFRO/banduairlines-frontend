import type { RouteRecordRaw } from 'vue-router'

export default [
  { path: 'vuelos', name: 'admin-vuelos', component: () => import('../../views/administracion/VistaVuelos.vue') },
  { path: 'vuelos/nuevo', name: 'admin-vuelo-nuevo', component: () => import('../../components/administracion/FormularioVuelo.vue') },
  { path: 'vuelos/:id(\\d+)', name: 'admin-vuelo-detalle', component: () => import('../../components/administracion/DetalleVuelo.vue') },
  { path: 'vuelos/:id(\\d+)/editar', name: 'admin-vuelo-editar', component: () => import('../../components/administracion/FormularioVuelo.vue') },
] satisfies RouteRecordRaw[]
