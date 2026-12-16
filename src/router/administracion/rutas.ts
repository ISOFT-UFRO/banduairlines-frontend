import type { RouteRecordRaw } from 'vue-router'

export default [
  { path: 'rutas', name: 'admin-rutas', component: () => import('../../views/administracion/VistaRutas.vue') },
  { path: 'rutas/nueva', name: 'admin-ruta-nueva', component: () => import('../../components/administracion/FormularioRuta.vue') },
  { path: 'rutas/:id(\\d+)/editar', name: 'admin-ruta-editar', component: () => import('../../components/administracion/FormularioRuta.vue') },
] satisfies RouteRecordRaw[]
