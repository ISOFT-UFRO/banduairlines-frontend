import type { RouteRecordRaw } from 'vue-router'

export default [
  { path: 'rutas', name: 'admin-rutas', component: () => import('../views/VistaRutas.vue') },
  { path: 'rutas/nueva', name: 'admin-ruta-nueva', component: () => import('../views/FormularioRuta.vue') },
  { path: 'rutas/:id(\\d+)/editar', name: 'admin-ruta-editar', component: () => import('../views/FormularioRuta.vue') },
] satisfies RouteRecordRaw[]
