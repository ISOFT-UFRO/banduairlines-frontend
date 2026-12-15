import type { RouteRecordRaw } from 'vue-router'

export default [
  { path: 'viajes', name: 'admin-viajes', component: () => import('../views/VistaViajes.vue') },
  { path: 'viajes/consulta', name: 'admin-viaje-detalle', component: () => import('../views/DetalleViaje.vue') },
] satisfies RouteRecordRaw[]
