import type { RouteRecordRaw } from 'vue-router'
import { permitirAdministrador } from '../guardiasRol'

export default [
  { path: 'vuelos', name: 'admin-vuelos', component: () => import('../../views/administracion/VistaVuelos.vue') },
  { path: 'vuelos/nuevo', name: 'admin-vuelo-nuevo', component: () => import('../../views/administracion/FormularioVuelo.vue') },
  {
    path: 'vuelos/cabinas',
    name: 'admin-vuelo-cabinas',
    component: () => import('../../views/busqueda/admin/ConfigurarCabinas.vue'),
    meta: { rol: 'ADMINISTRADOR' },
    beforeEnter: permitirAdministrador,
  },
  { path: 'vuelos/:id(\\d+)', name: 'admin-vuelo-detalle', component: () => import('../../views/administracion/DetalleVuelo.vue') },
  { path: 'vuelos/:id(\\d+)/editar', name: 'admin-vuelo-editar', component: () => import('../../views/administracion/FormularioVuelo.vue') },
] satisfies RouteRecordRaw[]
