export type NivelFidelizacion =
  | 'BASICO'
  | 'PLATA'
  | 'ORO'

export type MotivoBloqueo =
  | 'BENEFICIO_AGOTADO'
  | 'NIVEL_INSUFICIENTE'
  | 'PUNTOS_INSUFICIENTES'

export interface Beneficio {
  idBeneficio: number
  nombre: string
  descripcion: string | null
  nivelRequerido: NivelFidelizacion
  costoPuntos: number
  disponible: boolean
  motivoBloqueo: MotivoBloqueo | null
}

export type EstadoCatalogo =
  | 'cargando'
  | 'listo'
  | 'sin-sesion'
  | 'sin-permiso'
  | 'error'