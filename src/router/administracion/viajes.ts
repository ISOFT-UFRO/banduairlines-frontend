import type { RouteRecordRaw } from 'vue-router'

export default [
  { path: 'viajes', name: 'admin-viajes', component: () => import('../../views/administracion/VistaViajes.vue') },
  { path: 'viajes/consulta', name: 'admin-viaje-detalle', component: () => import('../../views/administracion/DetalleViaje.vue') },
] satisfies RouteRecordRaw[]
