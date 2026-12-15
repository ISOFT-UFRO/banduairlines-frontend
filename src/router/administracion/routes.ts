// Se agregó vue-router al frontend porque no estaba declarado.
// Administración lo usa para registrar sus rutas y navegar entre sus pantallas.
import type { RouteRecordRaw } from 'vue-router'
import MarcoAdministracion from './components/MarcoAdministracion.vue'

const rutasPantallas = import.meta.glob<RouteRecordRaw[]>('./routes/*.ts', { eager: true, import: 'default' })

export default [
  {
    path: '/administracion',
    component: MarcoAdministracion,
    children: [
      { path: '', name: 'admin-inicio', component: () => import('./views/VistaPanel.vue') },
      ...Object.values(rutasPantallas).flat(),
    ],
  },
] satisfies RouteRecordRaw[]
