<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import NavbarReportes from '../../components/reportes/NavbarReportes.vue';
import BotonRegresar from '../../components/reportes/BotonRegresar.vue';
import FiltrosReportes from '../../components/reportes/FiltrosReportes.vue';
import TarjetasMetricas from '../../components/reportes/TarjetasMetricas.vue';
import GraficosReportes from '../../components/reportes/GraficosReportes.vue';
import { obtenerEstadisticasComerciales } from '../../services/reportes/reportes.service.ts';
import { fechaLocal, semana } from '../../utils/reportes/fechas';
import type { EstadisticasComercialesResponse, FiltroReportesParams } from '../../types/reportes/reportes.types.ts';

const props = defineProps<{ token?: string; destinos?: Record<string, string>; logo?: string; destinoRegreso?: string }>();
const emit = defineEmits<{ regresar: [] }>();
const datos = ref<EstadisticasComercialesResponse | null>(null);
const cargando = ref(false);
const error = ref('');
const demo = ref(false);
const filtros = ref<FiltroReportesParams>({
  ...semana(fechaLocal(new Date())),
  agrupacion: 'SEMANAL'
});
let solicitud = 0;

async function consultar(nuevos = filtros.value) {
  filtros.value = nuevos;
  const id = ++solicitud;
  demo.value = false;
  datos.value = null;
  error.value = '';
  cargando.value = true;
  try {
    const respuesta = await obtenerEstadisticasComerciales(nuevos, props.token);
    if (id === solicitud) datos.value = respuesta;
  } catch (e) {
    if (id === solicitud) error.value = e instanceof Error ? e.message : 'Error de consulta';
  } finally {
    if (id === solicitud) cargando.value = false;
  }
}

function mostrarDemo() {
  ++solicitud;
  cargando.value = false;
  demo.value = true;
  error.value = '';
  datos.value = {
    totalVentas: 120,
    ingresosTotales: 8400000,
    ocupacionAsientos: { asientosOcupados: 120, capacidadAsientos: 160, porcentajeOcupacion: 75 },
    serieTemporal: [{ periodo: 'Semana de ejemplo', totalVentas: 120, ingresosTotales: 8400000 }],
    rutasMasUtilizadas: [{ rutaId: 1, origenIata: 'SCL', destinoIata: 'ZCO', boletosVendidos: 120, porcentajeSobreTotal: 100 }],
    estadosReserva: [{ estado: 'CONFIRMADA', cantidad: 120, monto: 8400000 }],
    estadosPago: [{ estado: 'PAGADO', cantidad: 120, monto: 8400000 }],
    tiposPasajero: [{ tipo: 'ADULTO', cantidad: 120, proporcion: 100 }],
    tarifasYClases: [{ packTarifarioId: 1, packTarifarioNombre: 'Ejemplo', claseCabina: 'ECONOMY', cantidadBoletos: 120, ingresosGenerados: 8400000 }]
  };
}

onMounted(() => void consultar());
watch(() => props.token, () => void consultar());
</script>

<template>
  <NavbarReportes :destinos="props.destinos" :logo="props.logo" />
  <div class="retorno"><BotonRegresar :destino="props.destinoRegreso" @regresar="emit('regresar')" /></div>
  <main class="rf1">
    <header>
      <small>ADMINISTRACIÓN</small>
      <h1>Estadísticas comerciales</h1>
      <p>Consulta los resultados comerciales de BanduAirlines por semana.</p>
    </header>
    <FiltrosReportes :loading="cargando" @apply="consultar" />
    <div v-if="error" class="error" role="alert">
      {{ error }}
      <button @click="consultar()">Reintentar</button>
    </div>
    <div v-if="demo" class="aviso">
      Demostración: datos ficticios fijos, no corresponden a los filtros ni al backend.
    </div>
    <div class="toolbar">
      <span v-if="cargando" role="status">Consultando…</span>
      <span v-else-if="!demo">Período solicitado: {{ filtros.fechaInicio }} — {{ filtros.fechaFin }}</span>
      <button v-if="!demo" :disabled="cargando" @click="mostrarDemo">Vista de demostración</button>
      <button v-else @click="consultar()">Volver a datos reales</button>
    </div>
    <TarjetasMetricas :datos="datos" />
    <GraficosReportes :datos="datos" />
  </main>
</template>

<style scoped>
.retorno { background: #fff; padding: 12px 34px; text-align: left; }
.rf1 {
  box-sizing: border-box;
  width: 100%;
  min-height: 100vh;
  padding: 24px;
  background: #f8fafc;
  color: #142d4e;
  text-align: left;
  display: grid;
  align-content: start;
  gap: 20px;
  font-family: system-ui, sans-serif;
  color-scheme: light;
}
.rf1 h1 {
  color: #142d4e;
  font-size: 28px;
  font-weight: 700;
  margin: 6px 0;
  line-height: 1.3;
}
.rf1 header p { color: #64748b; margin: 0; }
.rf1 header small { color: #2563eb; font-weight: 700; letter-spacing: 1px; }
.rf1 :deep(.panel) {
  box-sizing: border-box;
  background: #ffffff;
  color: #142d4e;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 20px;
  min-width: 0;
  min-height: 134px;
}
.rf1 :deep(h2) { color: #142d4e; font-size: 17px; margin: 0 0 16px; }
.rf1 :deep(h3), .rf1 :deep(h4) { color: #64748b; font-size: 18px; font-weight: 400; }
.rf1 :deep(label) { color: #334155; font-weight: 600; }
.rf1 :deep(input), .rf1 :deep(select), .rf1 :deep(option) { color: #172033; background: #ffffff; }
.rf1 :deep(input::placeholder) { color: #64748b; opacity: 1; }
.rf1 :deep(button) {
  font: inherit;
  font-size: 13px;
  border: 1px solid #cbd5e1;
  border-radius: 7px;
  padding: 9px 14px;
  background: #ffffff;
  color: #142d4e;
  cursor: pointer;
}
.rf1 :deep(button.primary) { background: #123b66; color: #ffffff; }
.rf1 :deep(button:disabled) { opacity: .55; cursor: default; }
.rf1 :deep(button:focus-visible), .rf1 :deep(input:focus-visible), .rf1 :deep(select:focus-visible) { outline: 2px solid #2563eb; outline-offset: 2px; }
.error, .aviso { padding: 14px; border-radius: 8px; background: #fef2f2; color: #991b1b; }
.aviso { background: #fff7ed; color: #9a3412; }
.toolbar { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; font-size: 13px; color: #475569; }
@media (max-width: 600px) {
  .rf1 { padding: 16px; gap: 16px; }
  .rf1 h1 { font-size: 24px; }
  .rf1 :deep(.panel) { padding: 16px; }
}
</style>
