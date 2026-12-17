import type { MotivoCancelacion } from '../../types/checkin/cancelacion'

export const NOMBRE_AEROLINEA = 'Araucanía Air'

/** No hay cancelación online entre 1 h y 0 h antes de la primera salida. */
export const MINUTOS_LIMITE_CANCELACION_ONLINE = 60

export const PORCENTAJE_DESCUENTO_CUPON = 100

export const MESES_VIGENCIA_CUPON = 12

/** Solo ilustrativo: mismo formato que genera el backend (RB + 10 caracteres al azar). */
export const CODIGO_CUPON_EJEMPLO = 'RBK7M2QX9PLA'

export interface OpcionMotivo {
  valor: MotivoCancelacion
  etiqueta: string
}

export const OPCIONES_MOTIVO: OpcionMotivo[] = [
  { valor: 'CAMBIO_DE_PLANES', etiqueta: 'Cambio de planes' },
  { valor: 'SALUD', etiqueta: 'Motivos de salud' },
  { valor: 'CAMBIO_DE_ITINERARIO', etiqueta: 'Cambio de horario o itinerario del vuelo' },
  { valor: 'OTRA_OPCION_DE_VIAJE', etiqueta: 'Encontré otra opción de viaje' },
  { valor: 'OTRO', etiqueta: 'Otro motivo' },
]

export const CONDICIONES_CUPON: string[] = [
  `Descuento de ${PORCENTAJE_DESCUENTO_CUPON}% sobre la tarifa de 1 pasaje.`,
  'Es de uso único: se aplica en una sola compra.',
  `Vigencia de ${MESES_VIGENCIA_CUPON} meses desde la fecha de emisión.`,
  'Se canjea en el paso de pago de “Reservar vuelos”.',
  'No es canjeable por dinero.',
]

export const PASOS_USO_CUPON: string[] = [
  'Elige tu próximo vuelo en “Reservar vuelos”.',
  'En el paso de pago, ingresa el código del cupón.',
  `El descuento de ${PORCENTAJE_DESCUENTO_CUPON}% se aplica a 1 pasaje.`,
]

export const MOTIVO_PRESENCIAL =
  'Si ya se despachó equipaje, cancelar a última hora obliga a retirarlo de la bodega y a revisar la situación por seguridad. Por eso, entre 1 h y 0 h antes de la salida la cancelación solo se gestiona presencialmente.'
