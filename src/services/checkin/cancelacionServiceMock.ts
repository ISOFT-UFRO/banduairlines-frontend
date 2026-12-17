import { MESES_VIGENCIA_CUPON, MINUTOS_LIMITE_CANCELACION_ONLINE, PORCENTAJE_DESCUENTO_CUPON } from '../../constants/checkin/cancelacion'
import {
  crearReservaDemo,
  ESCENARIOS,
  generarCodigoCupon,
  type EscenarioCancelacion,
} from '../../data/checkin/cancelacionMock'
import type { CuponReembolso, ResultadoCancelacion, SolicitudCancelacion } from '../../types/checkin/cancelacion'
import type { Reserva } from '../../types/checkin/reserva'
import {
  motivoNoCancelable,
  nombreCompleto,
  pasajerosConCupon,
  puedeCancelarOnline,
} from '../../utils/checkin/cancelacion'
import { sumarMeses } from '../../utils/checkin/fechas'
import { ErrorCancelacion, type CancelacionService } from './cancelacionService'

function esperar(ms: number): Promise<void> {
  return new Promise((resolver) => setTimeout(resolver, ms))
}

export function escenarioDesdeUrl(): EscenarioCancelacion {
  const valor = new URLSearchParams(window.location.search).get('escenario')
  return ESCENARIOS.find((escenario) => escenario === valor) ?? 'normal'
}

export function crearCancelacionServiceMock(
  escenario: EscenarioCancelacion,
  opciones: { demoraMs?: number; reloj?: () => Date } = {},
): CancelacionService {
  const demoraMs = opciones.demoraMs ?? 700
  const reloj = opciones.reloj ?? (() => new Date())
  const reservas = new Map<string, Reserva>()
  let intentos = 0

  function buscar(pnr: string): Reserva {
    const reserva = reservas.get(pnr)
    if (!reserva) throw new ErrorCancelacion('RESERVA_NO_ENCONTRADA', `No encontramos la reserva ${pnr}`)
    return reserva
  }

  return {
    async obtenerReserva(pnr) {
      await esperar(demoraMs)
      if (!reservas.has(pnr)) reservas.set(pnr, crearReservaDemo(pnr, escenario, reloj()))
      return structuredClone(buscar(pnr))
    },

    async cancelarReserva(solicitud: SolicitudCancelacion): Promise<ResultadoCancelacion> {
      await esperar(demoraMs)
      const reserva = buscar(solicitud.pnr)
      const ahora = reloj()

      const motivo = motivoNoCancelable(reserva)
      if (motivo) throw new ErrorCancelacion('RESERVA_NO_CANCELABLE', motivo)
      if (!puedeCancelarOnline(reserva, ahora, MINUTOS_LIMITE_CANCELACION_ONLINE)) {
        throw new ErrorCancelacion('FUERA_DE_PLAZO', 'Faltan menos de 1 hora para la salida')
      }

      const beneficiarios = pasajerosConCupon(reserva)
      intentos += 1
      if (escenario === 'error-emision' && intentos === 1 && beneficiarios.length > 0) {
        throw new ErrorCancelacion('EMISION_CUPONES', 'Servicio de cupones no disponible')
      }

      const emitidoEn = ahora.toISOString()
      const validoHasta = sumarMeses(ahora, MESES_VIGENCIA_CUPON).toISOString()
      const cupones: CuponReembolso[] = beneficiarios.map((pasajero) => ({
        codigo: generarCodigoCupon(),
        idPasajero: pasajero.idPasajero,
        nombrePasajero: nombreCompleto(pasajero),
        porcentajeDescuento: PORCENTAJE_DESCUENTO_CUPON,
        emitidoEn,
        validoHasta,
      }))

      reserva.estado = 'CANCELADA'
      return {
        pnr: reserva.pnr,
        estado: 'CANCELADA',
        canceladaEn: emitidoEn,
        cupones,
      }
    },
  }
}
