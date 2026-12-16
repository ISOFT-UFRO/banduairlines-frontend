import type {
  ReporteResumen,
  ResultadoEnvioReporte,
  SolicitudEnvioReporte,
  TipoErrorReporte,
} from '../../types/reportes/reportes'

export class ErrorReporte extends Error {
  readonly tipo: TipoErrorReporte

  constructor(tipo: TipoErrorReporte, mensaje: string) {
    super(mensaje)
    this.name = 'ErrorReporte'
    this.tipo = tipo
  }
}

/**
 * Códigos de prueba para simular errores al presionar "Ver" en modo mock.
 * TODO: Eliminar cuando se conecte con la API real del backend.
 */
const CODIGOS_ERROR_CARGA_MOCK = new Set<number>([2, 10])
const CODIGOS_NO_EXISTE_MOCK = new Set<number>([3, 99])

/**
 * Datos de prueba alineados con el diseño de Figma mientras se definen
 * los endpoints del backend para el módulo de Reportes.
 */
const REPORTES_MOCK: ReporteResumen[] = [
  { codigo: 1, fecha: '04/07/2026' },
  { codigo: 2, fecha: '04/08/2026' },
  { codigo: 3, fecha: '04/09/2026' },
  { codigo: 4, fecha: '04/10/2026' },
  { codigo: 5, fecha: '04/11/2026' },
  { codigo: 6, fecha: '04/12/2026' },
]

function esperar(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms)
  })
}

/**
 * Obtiene el listado histórico de reportes disponibles.
 * TODO: Reemplazar con la llamada al cliente HTTP de `core/` cuando esté disponible.
 */
export async function obtenerHistorialReportes(): Promise<ReporteResumen[]> {
  await esperar(180)
  return REPORTES_MOCK.map((reporte) => ({ ...reporte }))
}

/**
 * Verifica y obtiene el reporte seleccionado antes de abrir su detalle.
 * TODO: Reemplazar con la petición real al endpoint `GET /reportes/{codigo}`.
 */
export async function verificarReporteDisponible(codigo: number): Promise<ReporteResumen> {
  await esperar(220)

  if (CODIGOS_ERROR_CARGA_MOCK.has(codigo)) {
    throw new ErrorReporte(
      'carga',
      `No se pudo cargar el reporte #${codigo} correctamente. Intenta nuevamente.`,
    )
  }

  const encontrado = REPORTES_MOCK.find((reporte) => reporte.codigo === codigo)
  if (!encontrado || CODIGOS_NO_EXISTE_MOCK.has(codigo)) {
    throw new ErrorReporte(
      'no_encontrado',
      `El reporte #${codigo} no existe actualmente en la base de datos.`,
    )
  }

  return { ...encontrado }
}

/**
 * Envía un reporte por correo electrónico (simulado en modo mock).
 * TODO: Conectar con el endpoint real de envío de reportes del backend.
 */
export async function enviarReporte(
  solicitud: SolicitudEnvioReporte,
): Promise<ResultadoEnvioReporte> {
  await esperar(350)

  return {
    codigo: solicitud.codigo,
    correoDestino: solicitud.correoDestino.trim(),
    mensaje: `Reporte #${solicitud.codigo} enviado correctamente a ${solicitud.correoDestino.trim()}.`,
    enviadoEn: new Date().toISOString(),
  }
}
