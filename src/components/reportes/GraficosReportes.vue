<script setup lang="ts">
import { computed } from 'vue';
import type { EstadisticasComercialesResponse } from '../../types/reportes/reportes.types.ts';

const props = defineProps<{ datos: EstadisticasComercialesResponse | null }>();

const dinero = (n: number) => new Intl.NumberFormat('es-CL', {
  style: 'currency',
  currency: 'CLP'
}).format(n);

const paneles = computed(() => {
  const d = props.datos;
  return [
    {
      titulo: 'Ingresos por período',
      filas: d?.serieTemporal.map(x => ({
        nombre: x.periodo,
        valor: dinero(x.ingresosTotales),
        detalle: `${x.totalVentas} ventas`
      }))
    },
    {
      titulo: 'Rutas más utilizadas',
      filas: d?.rutasMasUtilizadas.map(x => ({
        nombre: `${x.origenIata} → ${x.destinoIata}`,
        valor: `${x.boletosVendidos} boletos`,
        detalle: `${x.porcentajeSobreTotal}%`
      }))
    },
    {
      titulo: 'Reservas por estado',
      filas: d?.estadosReserva.map(x => ({
        nombre: x.estado,
        valor: String(x.cantidad),
        detalle: dinero(x.monto)
      }))
    },
    {
      titulo: 'Pagos por estado',
      filas: d?.estadosPago.map(x => ({
        nombre: x.estado,
        valor: String(x.cantidad),
        detalle: dinero(x.monto)
      }))
    },
    {
      titulo: 'Tipos de pasajeros',
      filas: d?.tiposPasajero.map(x => ({
        nombre: x.tipo,
        valor: String(x.cantidad),
        detalle: `${x.proporcion}%`
      }))
    },
    {
      titulo: 'Packs y clases',
      filas: d?.tarifasYClases.map(x => ({
        nombre: `${x.packTarifarioNombre} / ${x.claseCabina}`,
        valor: `${x.cantidadBoletos} boletos`,
        detalle: dinero(x.ingresosGenerados)
      }))
    }
  ];
});
</script>

<template>
  <section class="tarjetas" aria-label="Desgloses comerciales">
    <article v-for="panel in paneles" :key="panel.titulo" class="panel">
      <p class="titulo">{{ panel.titulo }}</p>
      <template v-if="!datos || !panel.filas?.length">
        <strong class="valor">—</strong>
        <small class="detalle">{{ !datos ? 'Pendiente de consulta' : 'Sin resultados' }}</small>
      </template>
      <template v-else>
        <div v-for="(fila, i) in panel.filas" :key="i" class="fila">
          <strong class="valor">{{ fila.valor }}</strong>
          <small class="detalle">{{ fila.nombre }} · {{ fila.detalle }}</small>
        </div>
      </template>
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
