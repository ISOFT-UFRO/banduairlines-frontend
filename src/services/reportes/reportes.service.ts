
import type {
  EstadisticasComercialesResponse,
  FiltroReportesParams
} from '../../types/reportes/reportes.types.ts';

const API_BASE_URL = (
  import.meta.env.DEV
    ? ''
    : (import.meta.env.VITE_API_URL ?? import.meta.env.VITE_API_BASE_URL ?? '').trim()
).replace(/\/+$/, '');

const BASE = `${API_BASE_URL}/api/v1/admin/reportes/filtros`;

export class ReportesApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ReportesApiError';
    this.status = status;
  }
}

export async function manejarErrorHttp(response: Response, contexto: string): Promise<never> {
  const detalle = await extraerMensajeError(response);
  switch (response.status) {
    case 400:
      throw new ReportesApiError(detalle ?? 'Los filtros ingresados no son válidos.', 400);
    case 401:
      throw new ReportesApiError('La sesión no es válida o ha expirado.', 401);
    case 403:
      throw new ReportesApiError('No tienes permisos para consultar este reporte.', 403);
    case 404:
      throw new ReportesApiError(`El endpoint de ${contexto} no está disponible.`, 404);
    default:
      throw new ReportesApiError(
        detalle ? `HTTP ${response.status}: ${detalle}` : `El servidor respondió HTTP ${response.status}.`,
        response.status
      );
  }
}

async function extraerMensajeError(response: Response): Promise<string | null> {
  try {
    const tipo = response.headers.get('content-type') ?? '';
    if (!/json/i.test(tipo)) return null;
    const data = (await response.json()) as { message?: unknown; error?: unknown } | null;
    if (data && typeof data.message === 'string' && data.message.trim()) return data.message.trim();
    if (data && typeof data.error === 'string' && data.error.trim()) return data.error.trim();
  } catch {
    // Sin cuerpo JSON legible
  }
  return null;
}

function crearQuery(filtros: FiltroReportesParams): string {
  const query = new URLSearchParams();

  for (const [key, value] of Object.entries(filtros)) {
    if (
      value !== undefined &&
      value !== null &&
      value !== ''
    ) {
      query.set(key, String(value));
    }
  }

  return query.toString();
}

export async function obtenerEstadisticasComerciales(
  filtros: FiltroReportesParams,
  token?: string
): Promise<EstadisticasComercialesResponse> {
  const query = crearQuery(filtros);

  const headers: Record<string, string> = {
    Accept: 'application/json'
  };

  if (token?.trim()) {
    headers.Authorization = `Bearer ${token.trim()}`;
  }

  let response: Response;

  try {
    response = await fetch(`${BASE}?${query}`, {
      method: 'GET',
      headers,
      credentials: 'omit'
    });
  } catch {
    throw new ReportesApiError(
      'No se pudo conectar con el backend. Comprueba la red y la configuración CORS.',
      0
    );
  }

  if (!response.ok) {
    await manejarErrorHttp(response, 'estadísticas');
  }

  const data: unknown = await response.json();

  if (!esRespuestaValida(data)) {
    throw new ReportesApiError(
      'El formato de respuesta del backend no es compatible.',
      response.status
    );
  }

  return data;
}

function esRespuestaValida(
  data: unknown
): data is EstadisticasComercialesResponse {
  if (!data || typeof data !== 'object') {
    return false;
  }

  const respuesta = data as Record<string, unknown>;

  const ocupacion = respuesta.ocupacionAsientos;

  if (!ocupacion || typeof ocupacion !== 'object') {
    return false;
  }

  const asientos = ocupacion as Record<string, unknown>;

  return (
    typeof respuesta.totalVentas === 'number' &&
    typeof respuesta.ingresosTotales === 'number' &&
    typeof asientos.asientosOcupados === 'number' &&
    typeof asientos.capacidadAsientos === 'number' &&
    typeof asientos.porcentajeOcupacion === 'number' &&
    Array.isArray(respuesta.serieTemporal) &&
    Array.isArray(respuesta.rutasMasUtilizadas) &&
    Array.isArray(respuesta.estadosReserva) &&
    Array.isArray(respuesta.estadosPago) &&
    Array.isArray(respuesta.tiposPasajero) &&
    Array.isArray(respuesta.tarifasYClases)
  );
}