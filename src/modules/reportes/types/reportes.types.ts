export interface FiltroReportesParams {
  fechaInicio: string; fechaFin: string; agrupacion: 'SEMANAL';
  rutaId?: number; origenIata?: string; destinoIata?: string;
  estadoReserva?: string; estadoPago?: string; tipoPasajero?: string;
  packTarifarioId?: number; claseCabina?: string;
}
export interface EstadisticasComercialesResponse {
  totalVentas: number; ingresosTotales: number;
  ocupacionAsientos: { asientosOcupados: number; capacidadAsientos: number; porcentajeOcupacion: number };
  serieTemporal: { periodo: string; totalVentas: number; ingresosTotales: number }[];
  rutasMasUtilizadas: { rutaId: number; origenIata: string; destinoIata: string; boletosVendidos: number; porcentajeSobreTotal: number }[];
  estadosReserva: { estado: string; cantidad: number; monto: number }[];
  estadosPago: { estado: string; cantidad: number; monto: number }[];
  tiposPasajero: { tipo: string; cantidad: number; proporcion: number }[];
  tarifasYClases: { packTarifarioId: number; packTarifarioNombre: string; claseCabina: string; cantidadBoletos: number; ingresosGenerados: number }[];
}
