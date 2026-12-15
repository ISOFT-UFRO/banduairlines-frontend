import type {
  MovimientoPuntos
} from '../../services/cuentas/fidelizacionResumenService'

export interface SolicitudCanje {
  idBeneficio: number
}

export interface RespuestaCanje {
  idCanje: number
  saldoAnterior: number
  puntosDescontados: number
  saldoActual: number
  movimiento: MovimientoPuntos
}

export type EstadoCanje =
  | 'inactivo'
  | 'confirmando'
  | 'procesando'
  | 'exito'
  | 'rechazado'
  | 'error'

export type CodigoRechazoCanje =
  | 'BENEFICIO_AGOTADO'
  | 'BENEFICIO_NO_ENCONTRADO'
  | 'NIVEL_INSUFICIENTE'
  | 'PUNTOS_INSUFICIENTES'
  | 'CANJE_DUPLICADO'
  | 'CUENTA_NO_ENCONTRADA'
  | 'MILLAS_NO_DISPONIBLES'
  | 'MOVIMIENTOS_NO_DISPONIBLES'