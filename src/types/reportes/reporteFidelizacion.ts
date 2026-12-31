import type { PeriodoOperacional } from './reporteOperacional'

export type NivelSocioFiltro = '' | 'BASICO' | 'PLATA' | 'ORO'

export interface FiltroReporteFidelizacion {
  periodo: PeriodoOperacional
  desde: string
  hasta: string
  nivelSocio?: NivelSocioFiltro
  promocionId?: number
}

export interface PromocionCatalogoApi {
  id: number
  codigo: string
  activa: boolean
}

export interface PuntoEvolucionFidelizacionApi {
  fecha: string
  millasAcumuladas: number
  millasCanjeadas: number
  nuevosSocios?: number
  usosCupones?: number
}

export interface SocioPorNivelApi {
  nivel: string
  cantidadSocios: number
  porcentaje: number
}

export interface EfectividadPromocionApi {
  codigo: string
  tipoDescuento: 'PORCENTAJE' | 'MONTO_FIJO' | string
  valor: number
  usosActuales: number
  usosMaximos: number | null
  totalDescontadoClp: number
  ingresoGeneradoClp: number
}

export interface MovimientoMillasTipoApi {
  tipo?: string
  nombre: string
  millas: number
}

export interface ReporteFidelizacionResponse {
  desde: string
  hasta: string
  fechaMinimaDisponible?: string | null
  nivelSocio: string | null
  promocionId: number | null
  kpis: {
    nuevosSocios: number
    deltaNuevosSociosPct: number | null
    sociosActivosTotales: number
    deltaSociosActivosPct?: number | null
    millasAcumuladas: number
    deltaMillasAcumuladasPct: number | null
    millasCanjeadas: number
    deltaMillasCanjeadasPct: number | null
    cuponesPromocionalesUsados: number
    deltaCuponesUsadosPct?: number | null
    totalDescuentoClp?: number
  }
  evolucionDiaria: PuntoEvolucionFidelizacionApi[]
  sociosPorNivel: SocioPorNivelApi[]
  efectividadPromociones: EfectividadPromocionApi[]
  movimientosMillasPorTipo: MovimientoMillasTipoApi[]
  beneficiosPrograma: {
    vuelosPagadosConMillas: number
    porcentajeBoletosConSocio: number
  }
}
