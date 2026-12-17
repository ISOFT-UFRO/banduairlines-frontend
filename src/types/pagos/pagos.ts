// Contratos del backend de Pagos (dto/pagos/*.java). Fechas en ISO-8601 UTC.

export type EstadoPago = 'PENDIENTE' | 'PAGADO' | 'RECHAZADO'

export interface MedioPago {
  nombre?: string
  ultimosDigitos?: string
}

/** GET /api/v1/pagos/{pagoId} */
export interface PagoDetalle {
  pagoId: number
  reservaId: number
  codigoReserva: string
  estado: EstadoPago
  montoCLP: number
  medioPago?: MedioPago
  ordenFlow?: number
  fechaPago?: string
  motivoRechazo?: string
  boletaId?: number
  puedeReintentar?: boolean
}

export interface LineaBoleta {
  concepto: string
  descripcion: string
  montoCLP: number
}

/** GET /api/v1/pagos/boletas/{boletaId} y GET /api/v1/pagos/reservas/{reservaId}/boleta */
export interface BoletaApi {
  boletaId: number
  numeroBoleta: number
  fechaEmision: string
  formaEmision: string
  reservaId: number
  codigoReserva: string
  receptor: string
  pasajeros: string[]
  lineas: LineaBoleta[]
  descuentoCLP: number | null
  totalCLP: number
  pago: {
    estado: EstadoPago
    medioPago: MedioPago | null
    ordenFlow: number | null
    fechaPago: string | null
  }
}
