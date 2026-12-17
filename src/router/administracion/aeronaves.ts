import type { RouteRecordRaw } from 'vue-router'

export default [
  { path: 'aeronaves', name: 'admin-aeronaves', component: () => import('../../views/administracion/VistaAeronaves.vue') },
  { path: 'aeronaves/nueva', name: 'admin-aeronave-nueva', component: () => import('../../views/administracion/FormularioAeronave.vue') },
  { path: 'aeronaves/:id(\\d+)', name: 'admin-aeronave-detalle', component: () => import('../../views/administracion/FormularioAeronave.vue') },
  { path: 'aeronaves/:id(\\d+)/editar', name: 'admin-aeronave-editar', component: () => import('../../views/administracion/FormularioAeronave.vue') },
  { path: 'aeronaves/:id(\\d+)/asientos', name: 'admin-aeronave-asientos', component: () => import('../../views/administracion/VistaAsientos.vue') },
] satisfies RouteRecordRaw[]
