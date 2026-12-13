import type { InjectionKey } from 'vue'

export type SolicitudFidelizacion = <T>(ruta: string, init?: RequestInit) => Promise<T>
export const solicitudFidelizacionKey: InjectionKey<SolicitudFidelizacion> =
  Symbol('cuentas-rf7-solicitud')

export type NivelFidelizacion = 'BASICO' | 'PLATA' | 'ORO'

export interface MovimientoPuntos {
  idMovimiento: number
  tipo: 'ACUMULACION' | 'CANJE' | 'AJUSTE' | 'EXPIRACION'
  cantidadPuntos: number
  fecha: string
  descripcion: string | null
  codigoPNR: string | null
  idBeneficio: number | null
}

interface BeneficioDisponible {
  idBeneficio: number
  nombre: string
  descripcion: string
  nivelRequerido: NivelFidelizacion
  costoPuntos: number
  disponible: boolean
  motivoBloqueo: string | null
}

export interface ResumenFidelizacion {
  puntosDisponibles: number
  millasAcumuladas: number
  nivelActual: NivelFidelizacion
  multiplicadorPuntos: number
  progreso: {
    nivelSiguiente: NivelFidelizacion | null
    millasNivelSiguiente: number | null
    millasFaltantes: number
    porcentaje: number
  }
  beneficiosDisponibles: BeneficioDisponible[]
  movimientosRecientes: MovimientoPuntos[]
}

export interface PaginaMovimientos {
  contenido: MovimientoPuntos[]
  pagina: number
  tamano: number
  totalElementos: number
  totalPaginas: number
}

const base = '/api/v1/cuentas/actual/fidelizacion'
const opciones = { method: 'GET', cache: 'no-store', redirect: 'error' } as const

export function crearServicioFidelizacion(solicitar: SolicitudFidelizacion) {
  return {
    resumen: () => solicitar<ResumenFidelizacion>(base, opciones),
    async movimientos(pagina = 0, tamano = 20): Promise<PaginaMovimientos> {
      if (!Number.isInteger(pagina) || pagina < 0 || pagina > 2147483647 ||
          !Number.isInteger(tamano) || tamano < 1 || tamano > 100) {
        throw new RangeError('Página o tamaño de historial no válido.')
      }
      const consulta = new URLSearchParams({ pagina: String(pagina), tamano: String(tamano) })
      return solicitar<PaginaMovimientos>(base + '/movimientos?' + consulta, opciones)
    },
  }
}

export function mensajeFidelizacion(error: unknown, respaldo: string): string {
  const dato = error as { status?: number; code?: string; message?: string } | null | undefined
  if (
    dato?.status === 401 ||
    dato?.code === 'NO_AUTENTICADO' ||
    dato?.message === 'Se requiere una sesión vigente.'
  ) return 'Tu sesión venció. Vuelve a iniciar sesión.'
  if (dato?.status === 403 || dato?.code === 'ACCESO_DENEGADO') return 'El programa está disponible solo para pasajeros.'
  if (dato?.status === 404) return 'No se encontró tu cuenta de pasajero.'
  if (dato?.code === 'MOVIMIENTOS_NO_DISPONIBLES') return 'Los movimientos no están disponibles por ahora.'
  if (dato?.code === 'MILLAS_NO_DISPONIBLES') return 'Las millas no están disponibles por ahora.'
  if (dato?.status === 0) return 'No se pudo conectar con el servidor. Inténtalo nuevamente.'
  return respaldo
}
