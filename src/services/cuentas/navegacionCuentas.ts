import { useRouter, type Router } from 'vue-router'

export const inicioSesion = '/cuentas/inicio-sesion'

export function destinoTrasAcceso(router: Router, destino: unknown) {
  if (typeof destino === 'string' && destino.startsWith('/') &&
      !destino.startsWith('//') && !destino.includes('\\')) {
    const ruta = router.resolve(destino)
    if (ruta.matched.length && ruta.path !== inicioSesion) return ruta.fullPath
  }
  return '/cuentas/perfil'
}

export function usarNavegacionCuentas() {
  const router = useRouter()
  return (ruta: string, reemplazar = false) => {
    const actual = router.currentRoute.value
    const destino = ruta === inicioSesion && actual.path !== inicioSesion
      ? { path: inicioSesion, query: { redirect: actual.fullPath } }
      : ruta
    return reemplazar ? router.replace(destino) : router.push(destino)
  }
}
