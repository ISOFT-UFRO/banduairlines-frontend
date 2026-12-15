import type { RouteRecordRaw } from 'vue-router'

export default [
  { path: 'promociones', name: 'admin-promociones', component: () => import('../views/VistaPromociones.vue') },
  { path: 'promociones/nueva', name: 'admin-promociones-nuevo', component: () => import('../views/FormularioPromocion.vue') },
  { path: 'promociones/:id(\\d+)/editar', name: 'admin-promociones-editar', component: () => import('../views/FormularioPromocion.vue') },
] satisfies RouteRecordRaw[]
