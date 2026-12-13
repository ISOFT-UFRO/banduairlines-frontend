import { defineComponent, h } from 'vue'
import PerfilPasajeroPage from './pages/PerfilPasajeroPage.vue'
import { obtenerSesion, solicitarConSesion } from './services/inicioSesionService'

const VistaProtegida = defineComponent({
  setup() {
    return () => {
      const sesion = obtenerSesion()
      if (sesion) return h(PerfilPasajeroPage, { solicitar: solicitarConSesion })
      return h('main', [
        h('p', { role: 'status' }, 'Inicia sesión para continuar.'),
        h('button', { type: 'button', onClick: () => {
          window.history.pushState({}, '', '/cuentas/inicio-sesion')
          window.dispatchEvent(new PopStateEvent('popstate'))
        } }, 'Volver al inicio de sesión'),
      ])
    }
  },
})

export const rutaPerfilPasajero = {
  path: '/cuentas/perfil',
  name: 'cuentas-perfil',
  component: VistaProtegida,
}
