import { CLASES_CABINA } from '../../constants/busqueda/tarifas'
import type { ClaseCabinaDisponibilidad } from '../../types/busqueda/disponibilidad'
import type { AsientoAeronaveAdmin, CabinaBorrador, CapacidadCabinaItem } from '../../types/busqueda/programacion'
import type { ClaseCabina } from '../../types/busqueda/tarifas'

/** Crea la lista base con las tres clases de cabina del sistema. */
export function cabinasIniciales(economiaPorDefecto = 0): CabinaBorrador[] {
  return CLASES_CABINA.map(({ clase }) => ({
    claseCabina: clase,
    habilitada: clase === 'ECONOMY' && economiaPorDefecto > 0,
    capacidad: clase === 'ECONOMY' ? economiaPorDefecto : 0,
  }))
}

/** Calcula la cantidad de asientos por clase de cabina a partir del mapa de la aeronave. */
export function contarAsientosPorClase(asientos: AsientoAeronaveAdmin[]): Record<ClaseCabina, number> {
  const conteo: Record<ClaseCabina, number> = {
    ECONOMY: 0,
    PREMIUM_ECONOMY: 0,
    BUSINESS: 0,
  }
  for (const asiento of asientos) {
    if (Object.hasOwn(conteo, asiento.claseCabina)) {
      conteo[asiento.claseCabina]++
    }
  }
  return conteo
}

/** Construye un borrador editable a partir de los asientos registrados en una aeronave. */
export function cabinasDesdeAsientos(asientos: AsientoAeronaveAdmin[], totalAeronave: number): CabinaBorrador[] {
  const conteo = contarAsientosPorClase(asientos)
  const suma = conteo.ECONOMY + conteo.PREMIUM_ECONOMY + conteo.BUSINESS
  if (suma === 0) return cabinasIniciales(totalAeronave)
  return CLASES_CABINA.map(({ clase }) => ({
    claseCabina: clase,
    habilitada: conteo[clase] > 0,
    capacidad: conteo[clase],
  }))
}

/** Construye un borrador editable desde la disponibilidad actual de un vuelo. */
export function cabinasDesdeDisponibilidad(disponibilidad: ClaseCabinaDisponibilidad[]): CabinaBorrador[] {
  if (!disponibilidad.length) return cabinasIniciales()
  return CLASES_CABINA.map(({ clase }) => {
    const actual = disponibilidad.find(item => item.claseCabina === clase)
    const capacidad = actual?.capacidadTotal ?? 0
    return {
      claseCabina: clase,
      habilitada: !!actual && capacidad > 0,
      capacidad,
    }
  })
}

/** Total de asientos asignados entre las clases habilitadas. */
export function capacidadTotalCabinas(cabinas: CabinaBorrador[]): number {
  return cabinas.reduce((suma, item) => (
    item.habilitada && Number.isFinite(item.capacidad) && item.capacidad > 0 ? suma + item.capacidad : suma
  ), 0)
}

/** Valida la configuración de cabinas y devuelve un mensaje de error si es inválida. */
export function validarCabinas(cabinas: CabinaBorrador[], maximoAeronave?: number): string {
  const habilitadas = cabinas.filter(item => item.habilitada)
  if (!habilitadas.length) {
    return 'Activa al menos una clase de cabina para el vuelo.'
  }
  for (const item of habilitadas) {
    if (!Number.isInteger(item.capacidad) || item.capacidad < 1) {
      const etiqueta = CLASES_CABINA.find(c => c.clase === item.claseCabina)?.etiqueta ?? item.claseCabina
      return `La capacidad de ${etiqueta} debe ser un número entero mayor a 0.`
    }
  }
  if (maximoAeronave && maximoAeronave > 0) {
    const total = capacidadTotalCabinas(cabinas)
    if (total > maximoAeronave) {
      return `La capacidad asignada (${total}) supera los ${maximoAeronave} asientos de la aeronave.`
    }
  }
  return ''
}

/** Convierte el borrador al formato esperado por PUT /api/v1/admin/vuelos/{vueloId}/cabinas. */
export function aPayloadCabinas(cabinas: CabinaBorrador[]): CapacidadCabinaItem[] {
  return cabinas.map(item => ({
    claseCabina: item.claseCabina,
    capacidad: item.habilitada ? Math.trunc(item.capacidad) : 0,
  }))
}
