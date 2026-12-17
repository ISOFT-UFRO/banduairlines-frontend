import type { TramoItinerario } from '../../types/checkin/itinerario'
import type { TramoReserva } from '../../types/checkin/reserva'
import { MS_POR_MINUTO } from './cancelacion'
import { formatearDuracion, formatearHora } from './fechas'

const HORAS_MAXIMAS_CONEXION = 24

export interface PresentacionEstado {
  etiqueta: string
  tono: 'neutro' | 'info' | 'exito' | 'advertencia' | 'peligro'
  detalle: string
}

function minutosEntre(desde: string, hasta: string): number {
  return Math.round((Date.parse(hasta) - Date.parse(desde)) / MS_POR_MINUTO)
}

function horaEstimada(programada: string, retrasoMinutos: number): string {
  return formatearHora(new Date(Date.parse(programada) + retrasoMinutos * MS_POR_MINUTO))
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
  const { retrasoMinutos } = tramo

  switch (tramo.estado) {
    case 'PROGRAMADO':
      return { etiqueta: 'A tiempo', tono: 'exito', detalle: puerta }
    case 'EMBARCANDO':
      return { etiqueta: 'Embarcando', tono: 'info', detalle: puerta }
    case 'RETRASADO':
      if (retrasoMinutos <= 0) return { etiqueta: 'Retrasado', tono: 'advertencia', detalle: puerta }
      return {
        etiqueta: `Retrasado ${formatearDuracion(retrasoMinutos)}`,
        tono: 'advertencia',
        detalle: `Nueva salida estimada ${horaEstimada(tramo.salida, retrasoMinutos)} · llegada estimada ${horaEstimada(tramo.llegada, retrasoMinutos)}`,
      }
    case 'DESPEGADO':
    case 'EN_VUELO':
      return {
        etiqueta: tramo.estado === 'DESPEGADO' ? 'Despegado' : 'En vuelo',
        tono: 'info',
        detalle: `Llegada estimada ${horaEstimada(tramo.llegada, retrasoMinutos)}`,
      }
    case 'ATERRIZADO':
      return { etiqueta: 'Aterrizado', tono: 'neutro', detalle: `El vuelo ya llegó a ${tramo.destino.ciudad}` }
    case 'CANCELADO':
      return { etiqueta: 'Cancelado', tono: 'peligro', detalle: 'Acércate al mostrador de la aerolínea para reprogramar' }
  }
}

/** El check-in deja de ofrecerse cuando el primer vuelo ya salió o fue cancelado. */
export function ofreceCheckin(tramos: TramoItinerario[]): boolean {
  const estado = tramos[0]?.estado
  return estado === 'PROGRAMADO' || estado === 'EMBARCANDO' || estado === 'RETRASADO'
}
