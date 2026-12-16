import type { RouteRecordRaw } from 'vue-router'

export default [
  { path: 'promociones', name: 'admin-promociones', component: () => import('../../views/administracion/VistaPromociones.vue') },
  { path: 'promociones/nueva', name: 'admin-promociones-nuevo', component: () => import('../../components/administracion/FormularioPromocion.vue') },
  { path: 'promociones/:id(\\d+)/editar', name: 'admin-promociones-editar', component: () => import('../../components/administracion/FormularioPromocion.vue') },
] satisfies RouteRecordRaw[]
