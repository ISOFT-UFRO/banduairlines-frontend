import { MESES_VIGENCIA_CUPON, MINUTOS_LIMITE_CANCELACION_ONLINE, PORCENTAJE_DESCUENTO_CUPON } from '../../constants/checkin/cancelacion'
import type { CuponReembolso, ResultadoCancelacion, SolicitudCancelacion } from '../../types/checkin/cancelacion'
import type { Reserva } from '../../types/checkin/reserva'
import {
  motivoNoCancelable,
  MS_POR_MINUTO,
  nombreCompleto,
  pasajerosConCupon,
  puedeCancelarOnline,
} from '../../utils/checkin/cancelacion'
import { sumarMeses } from '../../utils/checkin/fechas'
import { ErrorCancelacion, type CancelacionService } from './cancelacionService'

export type EscenarioCancelacion =
  | 'normal'
  | 'con-checkin'
  | 'sin-reembolso'
  | 'fuera-de-plazo'
  | 'error-emision'
  | 'pendiente-pago'

export const ESCENARIOS: EscenarioCancelacion[] = [
  'normal',
  'con-checkin',
  'sin-reembolso',
  'fuera-de-plazo',
  'error-emision',
  'pendiente-pago',
]

// Mismo formato que CancelacionService.java: RB + 10 caracteres, sin O/0 ni I/1.
const ALFABETO_CUPON = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

function generarCodigoCupon(): string {
  const sufijo = Array.from({ length: 10 }, () => ALFABETO_CUPON[Math.floor(Math.random() * ALFABETO_CUPON.length)])
  return `RB${sufijo.join('')}`
}

function esperar(ms: number): Promise<void> {
  return new Promise((resolver) => setTimeout(resolver, ms))
}

function primeraSalidaDemo(escenario: EscenarioCancelacion, ahora: Date): Date {
  if (escenario === 'fuera-de-plazo') return new Date(ahora.getTime() + 43 * MS_POR_MINUTO)
  const salida = new Date(ahora)
  salida.setDate(salida.getDate() + 2)
  salida.setHours(8, 15, 0, 0)
  return salida
}

export function crearReservaDemo(pnr: string, escenario: EscenarioCancelacion, ahora: Date): Reserva {
  const salida1 = primeraSalidaDemo(escenario, ahora)
  const desde = (minutos: number) => new Date(salida1.getTime() + minutos * MS_POR_MINUTO).toISOString()
  const sinReembolso = escenario === 'sin-reembolso'
  const conCheckin = escenario === 'con-checkin'

  return {
    pnr,
    estado: escenario === 'pendiente-pago' ? 'PENDIENTE_PAGO' : 'CONFIRMADA',
    correoContacto: 'camila.fuentes@correo.cl',
    pack: sinReembolso
      ? { nombre: 'Pack Light', permiteReembolso: false }
      : { nombre: 'Pack Plus', permiteReembolso: true },
    pasajeros: [
      {
        idPasajero: 1,
        nombre: 'Camila',
        apellido: 'Fuentes',
        tipo: 'ADULTO',
        checkinRealizado: false,
        recibeCupon: !sinReembolso,
      },
      {
        idPasajero: 2,
        nombre: 'Sofía',
        apellido: 'Morales',
        tipo: 'NINO',
        checkinRealizado: false,
        recibeCupon: !sinReembolso,
      },
      {
        idPasajero: 3,
        nombre: 'Diego',
        apellido: 'Morales',
        tipo: 'ADULTO',
        checkinRealizado: conCheckin,
        recibeCupon: !sinReembolso && !conCheckin,
      },
    ],
    tramos: [
      {
        numeroVuelo: 'AR 1021',
        origen: { codigo: 'ZCO', ciudad: 'Temuco' },
        destino: { codigo: 'SCL', ciudad: 'Santiago' },
        salida: desde(0),
        llegada: desde(75),
      },
      {
        numeroVuelo: 'AR 1478',
        origen: { codigo: 'SCL', ciudad: 'Santiago' },
        destino: { codigo: 'PUQ', ciudad: 'Punta Arenas' },
        salida: desde(160),
        llegada: desde(365),
      },
    ],
  }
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
