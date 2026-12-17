import type { Itinerario, TramoItinerario } from '../../types/checkin/itinerario'
import { MS_POR_MINUTO } from '../../utils/checkin/cancelacion'
import { crearReservaDemo } from './cancelacionMock'

// Datos de prueba del itinerario (RF-03). El escenario se elige con ?escenario=... en la ruta.
export type EscenarioItinerario = 'normal' | 'en-vuelo' | 'vuelo-cancelado' | 'reasignacion' | 'error-carga'

export const ESCENARIOS_ITINERARIO: EscenarioItinerario[] = [
  'normal',
  'en-vuelo',
  'vuelo-cancelado',
  'reasignacion',
  'error-carga',
]

type Situacion = Pick<TramoItinerario, 'estado' | 'retrasoMinutos' | 'puerta'>

const A_TIEMPO: Situacion = { estado: 'PROGRAMADO', retrasoMinutos: 0, puerta: null }
const RETRASADO: Situacion = { estado: 'RETRASADO', retrasoMinutos: 20, puerta: null }
const CANCELADO: Situacion = { estado: 'CANCELADO', retrasoMinutos: 0, puerta: null }
const EN_VUELO: Situacion = { estado: 'EN_VUELO', retrasoMinutos: 0, puerta: '4' }

const SITUACIONES: Record<EscenarioItinerario, Situacion[]> = {
  normal: [A_TIEMPO, RETRASADO],
  'en-vuelo': [EN_VUELO, { ...A_TIEMPO, puerta: '12' }],
  'vuelo-cancelado': [A_TIEMPO, CANCELADO],
  reasignacion: [],
  'error-carga': [],
}

const AERONAVES = ['Airbus A320', 'Airbus A321']
const MINUTOS_DESDE_DESPEGUE = 40
const MS_POR_DIA = 24 * 60 * MS_POR_MINUTO

export function crearItinerarioDemo(pnr: string, escenario: EscenarioItinerario, ahora: Date): Itinerario {
  // Son los mismos vuelos de la reserva que usa la cancelación.
  const { estado, tramos } = crearReservaDemo(pnr, 'normal', ahora)
  const salidaOriginal = Date.parse(tramos[0]?.salida ?? ahora.toISOString())
  // Se adelanta un día para que, a cualquier hora, el primer vuelo esté dentro del plazo del check-in.
  const desfase =
    escenario === 'en-vuelo' ? ahora.getTime() - MINUTOS_DESDE_DESPEGUE * MS_POR_MINUTO - salidaOriginal : -MS_POR_DIA
  const mover = (fecha: string, minutos = 0) =>
    new Date(Date.parse(fecha) + desfase + minutos * MS_POR_MINUTO).toISOString()

  return {
    pnr,
    estadoReserva: estado,
    enReasignacion: escenario === 'reasignacion',
    actualizadoEn: new Date(ahora.getTime() - 2 * MS_POR_MINUTO).toISOString(),
    tramos: SITUACIONES[escenario].flatMap((situacion, indice) => {
      const tramo = tramos[indice]
      if (!tramo) return []
      return {
        ...tramo,
        ...situacion,
        salida: mover(tramo.salida),
        llegada: mover(tramo.llegada),
        salidaEstimada: mover(tramo.salida, situacion.retrasoMinutos),
        llegadaEstimada: mover(tramo.llegada, situacion.retrasoMinutos),
        aeronave: AERONAVES[indice] ?? null,
      }
    }),
  }
}
