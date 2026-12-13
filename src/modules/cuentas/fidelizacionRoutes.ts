import { defineComponent, h } from 'vue'
import ProgramaFrecuentePage from './pages/ProgramaFrecuentePage.vue'
import { obtenerSesion, solicitarConSesion } from './services/inicioSesionService'

const VistaProtegida = defineComponent({
  setup() {
    return () => {
      const sesion = obtenerSesion()
      if (sesion?.usuario.rol === 'PASAJERO') return h(ProgramaFrecuentePage, { solicitar: solicitarConSesion })
      return h('main', [
        h('p', { role: 'status' }, sesion ? 'El programa está disponible solo para pasajeros.' : 'Inicia sesión para continuar.'),
        h('button', { type: 'button', onClick: () => {
          window.history.pushState({}, '', '/cuentas/inicio-sesion')
          window.dispatchEvent(new PopStateEvent('popstate'))
        } }, 'Volver al inicio de sesión'),
      ])
    }
  },
})

export const rutaProgramaFrecuente = {
  path: '/cuentas/fidelizacion',
  name: 'cuentas-fidelizacion',
  component: VistaProtegida,
}
