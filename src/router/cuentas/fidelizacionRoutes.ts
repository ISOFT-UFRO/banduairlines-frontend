import ProgramaFrecuentePage from './pages/ProgramaFrecuentePage.vue'
import { solicitarConSesion } from './services/inicioSesionService'
import { protegerVista } from './protegerVista'

const VistaProtegida = protegerVista(ProgramaFrecuentePage, {
  permitir: (usuario) => usuario.rol === 'PASAJERO',
  propsPagina: { solicitar: solicitarConSesion },
  tituloSinPermiso: 'Programa para pasajeros',
  mensajeSinPermiso: 'El programa de fidelización está disponible solo para pasajeros.',
  accionSinPermiso: 'Volver a mi perfil',
  destinoSinPermiso: '/cuentas/perfil',
})

export const rutaProgramaFrecuente = {
  path: '/cuentas/fidelizacion',
  name: 'cuentas-fidelizacion',
  component: VistaProtegida,
}
