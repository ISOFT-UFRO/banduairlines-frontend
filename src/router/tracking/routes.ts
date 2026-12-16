import type { RouteRecordRaw } from 'vue-router'
import type { Rol } from '../../types/tracking/tracking'

const VistaSeguimiento = () => import('../../views/tracking/VistaSeguimiento.vue')
const VistaOperaciones = () => import('../../views/tracking/VistaOperaciones.vue')

function aVueloId(valor: string | string[] | undefined): number | undefined {
  return typeof valor === 'string' && /^\d{1,15}$/.test(valor) ? Number(valor) : undefined
}

const ROL_ADMIN: Rol = 'ADMINISTRADOR'

export const routes: RouteRecordRaw[] = [
  {
    path: '/tracking',
    name: 'tracking-seguimiento',
    component: VistaSeguimiento,
    meta: { titulo: 'Seguimiento de vuelos' },
  },
  {
    path: '/tracking/vuelos/:vueloId',
    name: 'tracking-vuelo',
    component: VistaSeguimiento,
    props: (ruta) => ({ vueloId: aVueloId(ruta.params.vueloId) }),
    meta: { titulo: 'Seguimiento de vuelos' },
  },
  {
    path: '/admin/tracking',
    name: 'tracking-operaciones',
    component: VistaOperaciones,
    meta: { titulo: 'Actualización operacional', rol: ROL_ADMIN },
  },
]

export default routes
