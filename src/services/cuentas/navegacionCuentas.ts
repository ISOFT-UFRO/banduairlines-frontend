/** Actualiza la ruta usando el manejador SPA existente en la aplicación. */
export function navegarCuentas(ruta: string): void {
  if (window.location.pathname === ruta) return

  window.history.pushState({}, '', ruta)
  window.dispatchEvent(new PopStateEvent('popstate'))
}
