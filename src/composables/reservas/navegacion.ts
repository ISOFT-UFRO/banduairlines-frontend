import { readonly, ref } from 'vue'

export type Paso = 'vuelo' | 'pasajeros' | 'asientos' | 'equipaje' | 'resumen'

export const PASOS: Paso[] = ['vuelo', 'pasajeros', 'asientos', 'equipaje', 'resumen']

/** 0 = "Revisa tu vuelo"; 1 a 4 = pasos del stepper. */
export const NUMERO_PASO: Record<Paso, number> = { vuelo: 0, pasajeros: 1, asientos: 2, equipaje: 3, resumen: 4 }

/** Rutas propias y de otros módulos. Las de otros módulos son supuestos. */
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

function leerHash(): Paso {
  const valor = window.location.hash.replace(/^#/, '') as Paso
  return PASOS.includes(valor) ? valor : 'vuelo'
}

const pasoActual = ref<Paso>(leerHash())
window.addEventListener('hashchange', () => {
  pasoActual.value = leerHash()
})

/** Paso que indica la URL (solo lectura). */
export const pasoEnUrl = readonly(pasoActual)

/** Cambia de paso. Con `reemplazar` no deja entrada en el historial (para redirecciones). */
export function irAPaso(paso: Paso, reemplazar = false): void {
  if (reemplazar) {
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}#${paso}`)
    pasoActual.value = paso
  } else if (pasoActual.value !== paso) {
    window.location.hash = paso
  }
  window.scrollTo({ top: 0 })
}

export function hrefPaso(paso: Paso): string {
  return `#${paso}`
}

function conQuery(base: string, parametros: Record<string, string>): string {
  const query = new URLSearchParams(parametros).toString()
  return `${base}${base.includes('?') ? '&' : '?'}${query}`
}

export function urlConfirmacion(reservaId: number): string {
  return conQuery(rutas.confirmacion, { id: String(reservaId) })
}

export function irAConfirmacion(reservaId: number): void {
  window.location.assign(urlConfirmacion(reservaId))
}

/** Id de reserva en la URL de confirmación, o null si no viene o no es válido. */
export function leerIdConfirmacion(): number | null {
  const id = Number(new URLSearchParams(window.location.search).get('id'))
  return Number.isInteger(id) && id > 0 ? id : null
}

/** Login de CUENTAS con regreso al paso indicado del flujo. */
export function urlInicioSesion(volverA: Paso): string {
  return conQuery(rutas.inicioSesion, { redirigir: `${rutas.flujo}#${volverA}` })
}

const PARAMETROS_SELECCION = ['tramos', 'pack', 'adultos', 'ninos', 'bebes', 'alternativaId', 'ciudades']

/** Parámetros de la URL actual, para leer la selección que envía Búsqueda. */
export function leerQuery(): Record<string, string> {
  return Object.fromEntries(new URLSearchParams(window.location.search))
}

/** Quita la selección de la URL para que recargar no cree otra reserva. */
export function limpiarSeleccionDeUrl(): void {
  const params = new URLSearchParams(window.location.search)
  for (const clave of PARAMETROS_SELECCION) params.delete(clave)
  const query = params.toString()
  window.history.replaceState(
    window.history.state,
    '',
    `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`,
  )
}
