import type { Reserva } from '../../types/checkin/reserva'
import { MS_POR_MINUTO } from '../../utils/checkin/cancelacion'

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

const ALFABETO_CUPON = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export function generarCodigoCupon(): string {
  const sufijo = Array.from({ length: 10 }, () => ALFABETO_CUPON[Math.floor(Math.random() * ALFABETO_CUPON.length)])
  return `RB${sufijo.join('')}`
}
