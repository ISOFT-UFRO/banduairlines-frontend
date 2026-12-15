import type { RouteRecordRaw } from 'vue-router'

export default [
  { path: 'aeronaves', name: 'admin-aeronaves', component: () => import('../views/VistaAeronaves.vue') },
  { path: 'aeronaves/nueva', name: 'admin-aeronave-nueva', component: () => import('../views/FormularioAeronave.vue') },
  { path: 'aeronaves/:id(\\d+)', name: 'admin-aeronave-detalle', component: () => import('../views/FormularioAeronave.vue') },
  { path: 'aeronaves/:id(\\d+)/asientos', name: 'admin-aeronave-asientos', component: () => import('../views/VistaAsientos.vue') },
] satisfies RouteRecordRaw[]
