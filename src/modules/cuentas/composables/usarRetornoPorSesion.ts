import { watch } from 'vue'
import { avisoSesion } from '../services/inicioSesionService'

// La baja exitosa limpia la sesión sin aviso y conserva su propia confirmación.
export function usarRetornoPorSesion() {
  watch(avisoSesion, aviso => {
    if (!aviso) return
    window.history.replaceState({}, '', '/cuentas/inicio-sesion')
    window.dispatchEvent(new PopStateEvent('popstate'))
  }, { immediate: true })
}
