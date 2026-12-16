import { type Router } from 'vue-router'

export const inicioSesion = '/cuentas/inicio-sesion'

export function destinoTrasAcceso(router: Router, destino: unknown) {
  if (typeof destino === 'string' && destino.startsWith('/') &&
      !destino.startsWith('//') && !destino.includes('\\')) {
    const ruta = router.resolve(destino)
    if (ruta.matched.length && ruta.path !== inicioSesion) return ruta.fullPath
  }
  return '/cuentas/perfil'
}

/** Actualiza la ruta usando el manejador SPA existente en la aplicación. */
export function navegarCuentas(ruta: string): void {
  if (window.location.pathname === ruta) return

  window.history.pushState({}, '', ruta)
  window.dispatchEvent(new PopStateEvent('popstate'))
}
