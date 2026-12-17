import type { CuponReembolso, ResultadoCancelacion } from '../../types/checkin/cancelacion'
import type { EstadoReserva, PasajeroReserva, Reserva, TipoPasajero, TramoReserva } from '../../types/checkin/reserva'
import { nombreCompleto, unirNombres } from '../../utils/checkin/cancelacion'
import { ErrorCancelacion, type CancelacionService } from './cancelacionService'
import { errorDesdeApi, type OperacionCancelacion } from './erroresApi'
import { obtenerReserva as obtenerReservaGuardada } from './reservaGuardada'
import { encabezadoAutorizacion, obtenerToken } from './sesion'

const API_URL: string = import.meta.env.DEV
  ? ''
  : (import.meta.env.VITE_API_URL ?? import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '')

const BASE = `${API_URL}/api/v1/checkin`

// PasajeroCancelacionResponse.java (Backend)
interface PasajeroApi {
  pasajero_id: number
  nombres: string
  apellidos: string
  tipo: TipoPasajero
  recibe_cupon: boolean
  motivo: string | null // por qué no recibe cupón: CHECKIN_REALIZADO, SIN_COBRO...
}

// TramoCancelacionResponse.java (Backend)
interface TramoApi {
  codigo_vuelo: string
  origen_iata: string
  origen_ciudad: string
  destino_iata: string
  destino_ciudad: string
  salida_programada: string
  llegada_programada: string
  pack: string | null
}

// CondicionesCancelacionResponse.java (Backend)
interface CondicionesApi {
  codigo_pnr: string
  estado_reserva: EstadoReserva
  correo_contacto: string
  tramos: TramoApi[]
  pasajeros: PasajeroApi[]
}

// CuponReembolsoResponse.java (Backend)
interface CuponApi {
  codigo_cupon: string
  pasajero_id: number
  nombres: string
  apellidos: string
  porcentaje_descuento: number
  vigente_desde: string
  vigente_hasta: string
}

// CancelacionResponse.java (Backend)
interface CancelacionApi {
  codigo_pnr: string
  cancelada_en: string
  cupones: CuponApi[]
}

function aPasajero(pasajero: PasajeroApi): PasajeroReserva {
  return {
    idPasajero: pasajero.pasajero_id,
    nombre: pasajero.nombres,
    apellido: pasajero.apellidos,
    tipo: pasajero.tipo,
    checkinRealizado: pasajero.motivo === 'CHECKIN_REALIZADO',
    recibeCupon: pasajero.recibe_cupon,
  }
}

function aTramo(tramo: TramoApi): TramoReserva {
  return {
    numeroVuelo: tramo.codigo_vuelo,
    origen: { codigo: tramo.origen_iata, ciudad: tramo.origen_ciudad },
    destino: { codigo: tramo.destino_iata, ciudad: tramo.destino_ciudad },
    salida: tramo.salida_programada,
    llegada: tramo.llegada_programada,
  }
}

function aReserva(datos: CondicionesApi): Reserva {
  // La ida y la vuelta pueden tener packs distintos.
  const packs = [...new Set(datos.tramos.map((tramo) => tramo.pack).filter((pack) => pack !== null))]
  return {
    pnr: datos.codigo_pnr,
    estado: datos.estado_reserva,
    correoContacto: datos.correo_contacto,
    pack: {
      nombre: unirNombres(packs) || 'Tarifa contratada',
      // El backend no informa el derecho a reembolso del pack: solo lo pierde quien no pagó (SIN_COBRO).
      permiteReembolso: datos.pasajeros.some((pasajero) => pasajero.motivo !== 'SIN_COBRO'),
    },
    pasajeros: datos.pasajeros.map(aPasajero),
    tramos: datos.tramos.map(aTramo),
  }
}

function aCupon(cupon: CuponApi): CuponReembolso {
  return {
    codigo: cupon.codigo_cupon,
    idPasajero: cupon.pasajero_id,
    nombrePasajero: nombreCompleto({ nombre: cupon.nombres, apellido: cupon.apellidos }),
    porcentajeDescuento: cupon.porcentaje_descuento,
    emitidoEn: cupon.vigente_desde,
    validoHasta: cupon.vigente_hasta,
  }
}

function aResultado(datos: CancelacionApi): ResultadoCancelacion {
  return {
    pnr: datos.codigo_pnr,
    estado: 'CANCELADA',
    canceladaEn: datos.cancelada_en,
    cupones: datos.cupones.map(aCupon),
  }
}

async function pedir<T>(operacion: OperacionCancelacion, ruta: string, opciones: RequestInit): Promise<T> {
  let respuesta: Response
  try {
    respuesta = await fetch(`${BASE}${ruta}`, opciones)
  } catch {
    throw errorDesdeApi(operacion, 0, null)
  }
  const cuerpo: unknown = await respuesta.json().catch(() => null)
  if (!respuesta.ok || cuerpo === null) throw errorDesdeApi(operacion, respuesta.status, cuerpo)
  return cuerpo as T
}

// Sin sesión, el backend exige el código y el correo con que se buscó la reserva en el formulario.
function pedirComoVisitante<T>(operacion: OperacionCancelacion, ruta: string, pnr: string): Promise<T> {
  const guardada = obtenerReservaGuardada()
  if (guardada?.codigo_pnr !== pnr) {
    throw new ErrorCancelacion(
      'RESERVA_NO_ENCONTRADA',
      'Para cancelar sin iniciar sesión, primero busca tu reserva con tu correo y tu código.',
    )
  }
  return pedir<T>(operacion, `/invitado${ruta}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ correo_electronico: guardada.correo, codigo_pnr: pnr }),
  })
}

export function crearCancelacionServiceHttp(): CancelacionService {
  const rutaUsuario = (pnr: string) => `/reservas/${encodeURIComponent(pnr)}/cancelacion`

  return {
    async obtenerReserva(pnr) {
      const datos = obtenerToken()
        ? await pedir<CondicionesApi>('obtener', rutaUsuario(pnr), { headers: encabezadoAutorizacion() })
        : await pedirComoVisitante<CondicionesApi>('obtener', '/reservas/cancelacion/condiciones', pnr)
      if (datos.tramos.length === 0) {
        throw new ErrorCancelacion('RESERVA_NO_CANCELABLE', `La reserva ${pnr} no tiene vuelos asociados.`)
      }
      return aReserva(datos)
    },

    // El backend aún no recibe el motivo de la cancelación, por eso no se envía.
    async cancelarReserva({ pnr }) {
      const datos = obtenerToken()
        ? await pedir<CancelacionApi>('cancelar', rutaUsuario(pnr), {
            method: 'POST',
            headers: encabezadoAutorizacion(),
          })
        : await pedirComoVisitante<CancelacionApi>('cancelar', '/reservas/cancelacion', pnr)
      return aResultado(datos)
    },
  }
}
