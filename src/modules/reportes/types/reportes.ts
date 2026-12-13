export interface ReporteResumen {
  codigo: number
  fecha: string
}

export interface SolicitudEnvioReporte {
  codigo: number
  correoDestino: string
}

export type TipoErrorReporte = 'carga' | 'no_encontrado'

export interface ResultadoEnvioReporte {
  codigo: number
  correoDestino: string
  mensaje: string
  enviadoEn: string
}
