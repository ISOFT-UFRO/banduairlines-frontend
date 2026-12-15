
export type MotivoCancelacion =
  | 'CAMBIO_DE_PLANES'
  | 'SALUD'
  | 'CAMBIO_DE_ITINERARIO'
  | 'OTRA_OPCION_DE_VIAJE'
  | 'OTRO'

export interface SolicitudCancelacion {
  pnr: string
  motivo: MotivoCancelacion | null
}

export interface CuponReembolso {
  codigo: string
  idPasajero: number
  nombrePasajero: string
  porcentajeDescuento: number
  emitidoEn: string
  validoHasta: string
}

export interface ResultadoCancelacion {
  pnr: string
  estado: 'CANCELADA'
  canceladaEn: string
  /** Correo de contacto de la reserva: los cupones siempre se envían ahí. */
  correoEnvio: string
  cupones: CuponReembolso[]
}

export type CodigoErrorCancelacion =
  | 'RESERVA_NO_ENCONTRADA'
  | 'RESERVA_NO_CANCELABLE'
  | 'FUERA_DE_PLAZO'
  | 'EMISION_CUPONES'
  | 'NO_AUTENTICADO'
  | 'ACCESO_DENEGADO'
  | 'DEMASIADOS_INTENTOS'
  | 'SIN_CONEXION'
  | 'SERVICIO_NO_DISPONIBLE'
  | 'DESCONOCIDO'


export type PasoCancelacion =
  | 'cargando'
  | 'error-carga'
  | 'revision' 
  | 'exitosa' 
  | 'fuera-de-plazo' 
  | 'error-emision' 

export interface IntentoFallido {
  intentoEn: string
  cuponesSolicitados: number
  motivo: string
}
