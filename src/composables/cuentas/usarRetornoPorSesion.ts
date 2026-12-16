import { useRouter } from 'vue-router'
import { watch } from 'vue'
import { avisoSesion } from '../../services/cuentas/inicioSesionService'

export function usarRetornoPorSesion() {
  const router = useRouter()
  watch(avisoSesion, aviso => {
    if (!aviso) return
    void router.replace('/cuentas/inicio-sesion')
  }, { immediate: true })
}
