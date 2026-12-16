import { computed } from 'vue'
import { useRoute, useRouter, type LocationQuery } from 'vue-router'

export type Paso = 'vuelo' | 'pasajeros' | 'asientos' | 'equipaje' | 'resumen'

export const PASOS: Paso[] = ['vuelo', 'pasajeros', 'asientos', 'equipaje', 'resumen']

/** 0 = "Revisa tu vuelo"; 1 a 4 = pasos del stepper. */
export const NUMERO_PASO: Record<Paso, number> = { vuelo: 0, pasajeros: 1, asientos: 2, equipaje: 3, resumen: 4 }

/** Rutas propias y de otros módulos. */
export const rutas = {
  flujo: '/reserva',
  confirmacion: '/reserva/confirmacion',
  inicio: '/',
  inicioSesion: '/cuentas/inicio-sesion',
  registro: '/cuentas/registro',
  checkin: '/checkin',
}

export function configurarRutas(cambios: Partial<typeof rutas>): void {
  Object.assign(rutas, cambios)
}

export function hrefPaso(paso: Paso): string {
  return `#${paso}`
}

function conQuery(base: string, parametros: Record<string, string>): string {
  const query = new URLSearchParams(parametros).toString()
  return `${base}${base.includes('?') ? '&' : '?'}${query}`
}

/**
 * CONTRATO CON PAGOS. Al volver de la pasarela, Pagos debe dejar al pasajero en:
 *
 *   - Pago aprobado o en proceso: /reserva/confirmacion?id={reservaId}
 *   - Pago rechazado o con tiempo agotado, para reintentar: /reserva#resumen
 *
 * `reservaId` es el que entrega POST /reservas/{id}/pago. Ambas entradas sirven con vue-router o con una
 * carga completa, siempre en la misma pestaña: el borrador y el token de invitado viven en sessionStorage.
 */
export function urlConfirmacion(reservaId: number): string {
  return conQuery(rutas.confirmacion, { id: String(reservaId) })
}

/** Id de reserva en la URL de confirmación, o null si no viene o no es válido. */
export function leerIdConfirmacion(query: LocationQuery): number | null {
  const id = Number(query.id)
  return Number.isInteger(id) && id > 0 ? id : null
}

/** Login de CUENTAS con regreso al paso indicado del flujo. */
export function urlInicioSesion(volverA: Paso): string {
  return conQuery(rutas.inicioSesion, { redirigir: `${rutas.flujo}#${volverA}` })
}

const PARAMETROS_SELECCION = ['tramos', 'pack', 'adultos', 'ninos', 'bebes', 'alternativaId', 'ciudades']

/** Navegación del flujo con vue-router. Llamar en el setup de las pantallas. */
export function usarNavegacion() {
  const router = useRouter()
  const route = useRoute()

  /** Paso que indica la URL. */
  const pasoEnUrl = computed<Paso>(() => {
    const valor = route.hash.replace(/^#/, '') as Paso
    return PASOS.includes(valor) ? valor : 'vuelo'
  })

  /** Falso si el pasajero se fue a otra página mientras se esperaba una respuesta del backend. */
  function enFlujo(): boolean {
    return router.currentRoute.value.path === rutas.flujo
  }

  /** Cambia de paso. Con `reemplazar` no deja entrada en el historial (para redirecciones). */
  function irAPaso(paso: Paso, reemplazar = false): void {
    if (!enFlujo()) return
    const destino = { path: rutas.flujo, query: route.query, hash: hrefPaso(paso) }
    void (reemplazar ? router.replace(destino) : router.push(destino))
    window.scrollTo({ top: 0 })
  }

  function irAConfirmacion(reservaId: number): void {
    if (enFlujo()) void router.push(urlConfirmacion(reservaId))
  }

  /** Abre la URL de pago: con vue-router si es una pantalla de la app, y con carga completa si es la pasarela. */
  function irAPago(urlPago: string): void {
    if (!enFlujo()) return
    const url = new URL(urlPago, window.location.origin)
    const ruta = url.pathname + url.search + url.hash
    if (url.origin === window.location.origin && router.resolve(ruta).matched.length > 0) void router.push(ruta)
    else window.location.assign(url.href)
  }

  /** Quita la selección de la URL para que recargar no cree otra reserva. */
  async function limpiarSeleccionDeUrl(): Promise<void> {
    if (!enFlujo()) return
    const query = Object.fromEntries(Object.entries(route.query).filter(([clave]) => !PARAMETROS_SELECCION.includes(clave)))
    await router.replace({ path: rutas.flujo, query, hash: route.hash })
  }

  return { router, route, pasoEnUrl, irAPaso, irAConfirmacion, irAPago, limpiarSeleccionDeUrl }
}
