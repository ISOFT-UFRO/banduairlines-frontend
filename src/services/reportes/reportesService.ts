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
  { codigo: 1, fecha: '05/04/2026' },
  { codigo: 2, fecha: '06/04/2026' },
  { codigo: 3, fecha: '07/04/2026' },
  { codigo: 4, fecha: '08/04/2026' },
  { codigo: 5, fecha: '09/04/2026' },
  { codigo: 6, fecha: '10/04/2026' },
  { codigo: 7, fecha: '11/04/2026' },
  { codigo: 8, fecha: '12/04/2026' },
  { codigo: 9, fecha: '13/04/2026' },
  { codigo: 10, fecha: '14/04/2026' },
  { codigo: 11, fecha: '15/04/2026' },
  { codigo: 12, fecha: '16/04/2026' },
  { codigo: 13, fecha: '17/04/2026' },
  { codigo: 14, fecha: '18/04/2026' },
  { codigo: 15, fecha: '19/04/2026' },
  { codigo: 16, fecha: '20/04/2026' },
  { codigo: 17, fecha: '21/04/2026' },
  { codigo: 18, fecha: '22/04/2026' },
  { codigo: 19, fecha: '23/04/2026' },
  { codigo: 20, fecha: '24/04/2026' },
  { codigo: 21, fecha: '25/04/2026' },
  { codigo: 22, fecha: '26/04/2026' },
  { codigo: 23, fecha: '27/04/2026' },
  { codigo: 24, fecha: '28/04/2026' },
  { codigo: 25, fecha: '29/04/2026' },
  { codigo: 26, fecha: '30/04/2026' },
  { codigo: 27, fecha: '01/05/2026' },
  { codigo: 28, fecha: '02/05/2026' },
  { codigo: 29, fecha: '03/05/2026' },
  { codigo: 30, fecha: '04/05/2026' },
  { codigo: 31, fecha: '05/05/2026' },
  { codigo: 32, fecha: '06/05/2026' },
  { codigo: 33, fecha: '07/05/2026' },
  { codigo: 34, fecha: '08/05/2026' },
  { codigo: 35, fecha: '09/05/2026' },
  { codigo: 36, fecha: '10/05/2026' },
  { codigo: 37, fecha: '11/05/2026' },
  { codigo: 38, fecha: '12/05/2026' },
  { codigo: 39, fecha: '13/05/2026' },
  { codigo: 40, fecha: '14/05/2026' },
  { codigo: 41, fecha: '15/05/2026' },
  { codigo: 42, fecha: '16/05/2026' },
  { codigo: 43, fecha: '17/05/2026' },
  { codigo: 44, fecha: '18/05/2026' },
  { codigo: 45, fecha: '19/05/2026' },
  { codigo: 46, fecha: '19/05/2026' },
  { codigo: 47, fecha: '19/05/2026' },
  { codigo: 48, fecha: '19/05/2026' },
  { codigo: 49, fecha: '20/05/2026' },
  { codigo: 50, fecha: '21/05/2026' },
  { codigo: 51, fecha: '22/05/2026' },
  { codigo: 52, fecha: '23/05/2026' },
  { codigo: 53, fecha: '24/05/2026' },
  { codigo: 54, fecha: '25/05/2026' },
  { codigo: 55, fecha: '26/05/2026' },
  { codigo: 56, fecha: '27/05/2026' },
  { codigo: 57, fecha: '28/05/2026' },
  { codigo: 58, fecha: '29/05/2026' },
  { codigo: 59, fecha: '30/05/2026' },
  { codigo: 60, fecha: '01/06/2026' },
  { codigo: 61, fecha: '02/06/2026' },
  { codigo: 62, fecha: '03/06/2026' },
  { codigo: 63, fecha: '04/06/2026' },
  { codigo: 64, fecha: '05/06/2026' },
  { codigo: 65, fecha: '06/06/2026' },
  { codigo: 66, fecha: '07/06/2026' },
  { codigo: 67, fecha: '08/06/2026' },
  { codigo: 68, fecha: '09/06/2026' },
  { codigo: 69, fecha: '10/06/2026' },
  { codigo: 70, fecha: '11/06/2026' },
  { codigo: 71, fecha: '12/06/2026' },
  { codigo: 72, fecha: '13/06/2026' },
  { codigo: 73, fecha: '14/06/2026' },
  { codigo: 74, fecha: '15/06/2026' },
  { codigo: 75, fecha: '16/06/2026' },
  { codigo: 76, fecha: '17/06/2026' },
  { codigo: 77, fecha: '18/06/2026' },
  { codigo: 78, fecha: '19/06/2026' },
  { codigo: 79, fecha: '20/06/2026' },
  { codigo: 80, fecha: '21/06/2026' },
  { codigo: 81, fecha: '22/06/2026' },
  { codigo: 82, fecha: '23/06/2026' },
  { codigo: 83, fecha: '24/06/2026' },
  { codigo: 84, fecha: '25/06/2026' },
  { codigo: 85, fecha: '26/06/2026' },
  { codigo: 86, fecha: '27/06/2026' },
  { codigo: 87, fecha: '28/06/2026' },
  { codigo: 88, fecha: '29/06/2026' },
  { codigo: 89, fecha: '30/06/2026' },
  { codigo: 90, fecha: '01/07/2026' },
  { codigo: 91, fecha: '02/07/2026' },
  { codigo: 92, fecha: '03/07/2026' },
  { codigo: 93, fecha: '04/07/2026' },
  { codigo: 94, fecha: '05/07/2026' },
  { codigo: 95, fecha: '06/07/2026' },
  { codigo: 96, fecha: '07/07/2026' },
  { codigo: 97, fecha: '08/07/2026' },
  { codigo: 98, fecha: '09/07/2026' },
  { codigo: 99, fecha: '10/07/2026' },
  { codigo: 100, fecha: '11/07/2026' },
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
