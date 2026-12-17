import type { EstadoVuelo, Itinerario, TramoItinerario } from '../../types/checkin/itinerario'
import type { Reserva, TramoReserva } from '../../types/checkin/reserva'
import { crearCancelacionServiceHttp } from './cancelacionServiceHttp'
import type { ItinerarioService } from './itinerarioService'
import { encabezadoAutorizacion, obtenerToken } from './sesion'

const API_URL: string = import.meta.env.DEV
  ? ''
  : (import.meta.env.VITE_API_URL ?? import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '')

// ItinerarioDTO.java (Backend)
interface VueloApi {
  codigo_vuelo: string
  salida_programada: string // hora local del aeropuerto, sin zona
  estado: EstadoVuelo
  retraso_minutos: number
}

async function consultarVuelos(reserva: Reserva): Promise<VueloApi[]> {
  const titular = reserva.pasajeros.find((pasajero) => pasajero.tipo === 'ADULTO')
  const respuesta = obtenerToken()
    ? await fetch(`${API_URL}/api/v1/checkin/usuario/itinerario`, { headers: encabezadoAutorizacion() })
    : await fetch(`${API_URL}/api/v1/checkin/invitado/itinerario`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pnr: reserva.pnr, apellidos: titular?.apellido ?? '' }),
      })
  if (!respuesta.ok) throw new Error(`Error ${respuesta.status} al consultar el itinerario`)
  return (await respuesta.json()) as VueloApi[]
}

// Mismo vuelo en las dos respuestas: igual código e igual hora local (yyyy-MM-ddTHH:mm).
function claveVuelo(codigo: string, salida: string): string {
  return `${codigo} ${salida.slice(0, 16)}`
}

function estadoInformado(vuelo: VueloApi | undefined, tramo: TramoReserva, ahora: Date): EstadoVuelo | null {
  if (!vuelo) return null
  if (vuelo.estado !== 'PROGRAMADO') return vuelo.estado
  // El retraso viene de Tracking, pero el estado no: puede seguir en PROGRAMADO con el vuelo retrasado o ya en viaje.
  if (Date.parse(tramo.salida) <= ahora.getTime()) return null
  return vuelo.retraso_minutos > 0 ? 'RETRASADO' : 'PROGRAMADO'
}

export function crearItinerarioServiceHttp(): ItinerarioService {
  const reservas = crearCancelacionServiceHttp()

  return {
    async obtenerItinerario(pnr): Promise<Itinerario> {
      // Los vuelos salen de las condiciones de cancelación: son de esa reserva y traen ciudad y zona horaria.
      // El itinerario no incluye las ciudades y, con sesión, mezcla los vuelos de todas las reservas.
      const reserva = await reservas.obtenerReserva(pnr)
      // Sin los estados igual se muestran los horarios.
      const vuelos = await consultarVuelos(reserva).catch(() => [])
      const porClave = new Map(vuelos.map((vuelo) => [claveVuelo(vuelo.codigo_vuelo, vuelo.salida_programada), vuelo]))
      const ahora = new Date()

      return {
        pnr: reserva.pnr,
        cancelada: reserva.estado === 'CANCELADA',
        enReasignacion: false,
        actualizadoEn: ahora.toISOString(),
        tramos: reserva.tramos.map((tramo): TramoItinerario => {
          const vuelo = porClave.get(claveVuelo(tramo.numeroVuelo, tramo.salida))
          return {
            ...tramo,
            aeronave: null,
            puerta: null,
            estado: estadoInformado(vuelo, tramo, ahora),
            retrasoMinutos: vuelo?.retraso_minutos ?? 0,
            // No se calculan: si el vuelo se reprogramó, la hora programada ya incluye el retraso.
            salidaEstimada: null,
            llegadaEstimada: null,
          }
        }),
      }
    },
  }
}
