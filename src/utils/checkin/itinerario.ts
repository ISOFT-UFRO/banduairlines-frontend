import type { EstadoVuelo, TramoItinerario } from '../../types/checkin/itinerario'
import type { TramoReserva } from '../../types/checkin/reserva'
import { MS_POR_MINUTO } from './cancelacion'
import { formatearDuracion, formatearHora } from './fechas'

const HORAS_MAXIMAS_CONEXION = 24
const HORAS_APERTURA_CHECKIN = 48
const HORAS_CIERRE_CHECKIN = 1
const ESTADOS_CON_CHECKIN: (EstadoVuelo | null)[] = ['PROGRAMADO', 'EMBARCANDO', 'RETRASADO']

export interface PresentacionEstado {
  etiqueta: string
  tono: 'neutro' | 'info' | 'exito' | 'advertencia' | 'peligro'
  detalle: string
}

function minutosEntre(desde: string, hasta: string): number {
  return Math.round((Date.parse(hasta) - Date.parse(desde)) / MS_POR_MINUTO)
}

export function duracionTramo(tramo: TramoReserva): string {
  return formatearDuracion(minutosEntre(tramo.salida, tramo.llegada))
}

/** Espera entre dos vuelos seguidos; null si el segundo no es una conexión (por ejemplo, el regreso). */
export function textoConexion(tramo: TramoReserva, siguiente: TramoReserva | undefined): string | null {
  if (!siguiente || siguiente.origen.codigo !== tramo.destino.codigo) return null
  const espera = minutosEntre(tramo.llegada, siguiente.salida)
  if (espera < 0 || espera >= HORAS_MAXIMAS_CONEXION * 60) return null
  return `Conexión en ${tramo.destino.ciudad} (${tramo.destino.codigo}) · ${formatearDuracion(espera)}`
}

/** Ciudades de la ida; en un viaje de ida y vuelta no se toma el regreso como destino. */
export function rutaItinerario(tramos: TramoReserva[]): string {
  const finDeLaIda = tramos.findIndex((tramo, indice) => !textoConexion(tramo, tramos[indice + 1]))
  return `${tramos[0]?.origen.ciudad ?? ''} → ${tramos[finDeLaIda]?.destino.ciudad ?? ''}`
}

/** Días de calendario entre la fecha del viaje y otra fecha del itinerario. */
export function diasDespues(inicio: string, fecha: string): number {
  const aDia = (valor: string) => {
    const dia = new Date(valor)
    return Date.UTC(dia.getFullYear(), dia.getMonth(), dia.getDate())
  }
  return Math.round((aDia(fecha) - aDia(inicio)) / (24 * 60 * MS_POR_MINUTO))
}

export function presentarEstado(tramo: TramoItinerario): PresentacionEstado {
  const puerta = `Puerta de embarque: ${tramo.puerta ?? 'por confirmar'}`
  const { retrasoMinutos, salidaEstimada, llegadaEstimada } = tramo

  switch (tramo.estado) {
    case null:
      return { etiqueta: 'Estado no disponible', tono: 'neutro', detalle: 'Revisa los paneles del aeropuerto' }
    case 'PROGRAMADO':
      return { etiqueta: 'A tiempo', tono: 'exito', detalle: puerta }
    case 'EMBARCANDO':
      return { etiqueta: 'Embarcando', tono: 'info', detalle: puerta }
    case 'RETRASADO':
      if (retrasoMinutos <= 0) return { etiqueta: 'Retrasado', tono: 'advertencia', detalle: puerta }
      return {
        etiqueta: `Retrasado ${formatearDuracion(retrasoMinutos)}`,
        tono: 'advertencia',
        detalle:
          salidaEstimada && llegadaEstimada
            ? `Nueva salida estimada ${formatearHora(salidaEstimada)} · llegada estimada ${formatearHora(llegadaEstimada)}`
            : 'Confirma la hora de salida en los paneles del aeropuerto',
      }
    case 'DESPEGADO':
    case 'EN_VUELO':
      return {
        etiqueta: tramo.estado === 'DESPEGADO' ? 'Despegado' : 'En vuelo',
        tono: 'info',
        detalle: llegadaEstimada
          ? `Llegada estimada ${formatearHora(llegadaEstimada)}`
          : `Llegada programada ${formatearHora(tramo.llegada)}`,
      }
    case 'ATERRIZADO':
      return { etiqueta: 'Aterrizado', tono: 'neutro', detalle: `El vuelo ya llegó a ${tramo.destino.ciudad}` }
    case 'CANCELADO':
      return { etiqueta: 'Cancelado', tono: 'peligro', detalle: 'Acércate al mostrador de la aerolínea para reprogramar' }
  }
}

/** Algún vuelo está dentro del plazo del check-in: de 48 h a 1 h antes de su salida. */
export function ofreceCheckin(tramos: TramoItinerario[], ahora: Date): boolean {
  return tramos.some((tramo) => {
    const minutos = minutosEntre(ahora.toISOString(), tramo.salida)
    return (
      ESTADOS_CON_CHECKIN.includes(tramo.estado) &&
      minutos >= HORAS_CIERRE_CHECKIN * 60 &&
      minutos <= HORAS_APERTURA_CHECKIN * 60
    )
  })
}
