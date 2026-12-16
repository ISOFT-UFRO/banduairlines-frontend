import type { PasajerosBusqueda } from '../../types/busqueda/pasajeros'

const NOMBRES: [keyof PasajerosBusqueda, string, string][] = [
  ['cantidadAdultos', 'adulto', 'adultos'],
  ['cantidadNinos', 'niño', 'niños'],
  ['cantidadBebes', 'bebé', 'bebés'],
]

/** Total de personas del grupo, incluidos los bebés. */
export function totalPasajeros(pasajeros: PasajerosBusqueda) {
  return pasajeros.cantidadAdultos + pasajeros.cantidadNinos + pasajeros.cantidadBebes
}

/** Texto del grupo por tipo, por ejemplo "2 adultos, 1 niño". */
export function resumenPasajeros(pasajeros: PasajerosBusqueda) {
  return NOMBRES
    .filter(([campo]) => pasajeros[campo] > 0)
    .map(([campo, singular, plural]) => {
      const cantidad = pasajeros[campo]
      return cantidad + ' ' + (cantidad === 1 ? singular : plural)
    })
    .join(', ')
}

/** Valida las mismas reglas que PasajerosBusquedaRequest del backend. */
export function errorPasajeros(pasajeros: PasajerosBusqueda) {
  if (totalPasajeros(pasajeros) < 1) return 'Debe viajar al menos un pasajero.'
  if (pasajeros.cantidadBebes > pasajeros.cantidadAdultos) {
    return 'Cada bebé debe viajar acompañado por un adulto distinto.'
  }
  return ''
}
