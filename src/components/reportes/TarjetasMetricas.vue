<script setup lang="ts">
import type { EstadisticasComercialesResponse } from '../../types/reportes/reportes.types.ts';

defineProps<{ datos: EstadisticasComercialesResponse | null }>();

const dinero = (n: number) => new Intl.NumberFormat('es-CL', {
  style: 'currency',
  currency: 'CLP'
}).format(n);
</script>

<template>
  <section class="tarjetas" aria-label="Indicadores comerciales">
    <article class="panel">
      <p class="titulo">Total de ventas</p>
      <strong class="valor">{{ datos ? datos.totalVentas.toLocaleString('es-CL') : '—' }}</strong>
      <small class="detalle">Ventas del período</small>
    </article>
    <article class="panel">
      <p class="titulo">Ingresos totales</p>
      <strong class="valor">{{ datos ? dinero(datos.ingresosTotales) : '—' }}</strong>
      <small class="detalle">Ingresos del período</small>
    </article>
    <article class="panel">
      <p class="titulo">Ocupación de asientos</p>
      <strong class="valor">{{ !datos ? '—' : datos.ocupacionAsientos.capacidadAsientos > 0 ? `${datos.ocupacionAsientos.porcentajeOcupacion.toFixed(1)}%` : 'No disponible' }}</strong>
      <small class="detalle">{{ datos ? datos.ocupacionAsientos.asientosOcupados : '—' }} asientos ocupados</small>
    </article>
  </section>
</template>

<style scoped>
.tarjetas {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
  align-items: stretch;
}

.tarjetas .panel {
  box-sizing: border-box;
  min-width: 0;
  min-height: 134px;
  padding: 20px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  color: #142d4e;
}

.tarjetas .panel .titulo {
  margin: 0 0 12px;
  color: #64748b;
  font-size: 16px;
  font-weight: 400;
  line-height: 1.4;
}

.tarjetas .panel .valor {
  display: block;
  color: #142d4e;
  font-size: 26px;
  font-weight: 700;
  line-height: 1.3;
  overflow-wrap: anywhere;
}

.tarjetas .panel .detalle {
  display: block;
  color: #64748b;
  font-size: 14px;
  font-weight: 400;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.fila + .fila {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid #e2e8f0;
}

@media (max-width: 900px) {
  .tarjetas {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 600px) {
  .tarjetas {
    grid-template-columns: 1fr;
  }

  .tarjetas .panel {
    padding: 16px;
  }
}
</style>
