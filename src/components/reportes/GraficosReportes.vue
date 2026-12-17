<script setup lang="ts">
import { computed } from 'vue'
import type { EstadisticasComercialesResponse } from '../../types/reportes/reportes.types.ts'
import '../../styles/reportes.css'

const props = defineProps<{ datos: EstadisticasComercialesResponse | null }>()

const dinero = (n: number) =>
  new Intl.NumberFormat('es-CL', {
    style: 'currency',
    currency: 'CLP',
  }).format(n)

const paneles = computed(() => {
  const d = props.datos
  return [
    {
      titulo: 'Ingresos por período',
      filas: d?.serieTemporal.map((x) => ({
        nombre: x.periodo,
        valor: dinero(x.ingresosTotales),
        detalle: `${x.totalVentas} ventas`,
      })),
    },
    {
      titulo: 'Rutas más utilizadas',
      filas: d?.rutasMasUtilizadas.map((x) => ({
        nombre: `${x.origenIata} → ${x.destinoIata}`,
        valor: `${x.boletosVendidos} boletos`,
        detalle: `${x.porcentajeSobreTotal}%`,
      })),
    },
    {
      titulo: 'Reservas por estado',
      filas: d?.estadosReserva.map((x) => ({
        nombre: x.estado,
        valor: String(x.cantidad),
        detalle: dinero(x.monto),
      })),
    },
    {
      titulo: 'Pagos por estado',
      filas: d?.estadosPago.map((x) => ({
        nombre: x.estado,
        valor: String(x.cantidad),
        detalle: dinero(x.monto),
      })),
    },
    {
      titulo: 'Tipos de pasajeros',
      filas: d?.tiposPasajero.map((x) => ({
        nombre: x.tipo,
        valor: String(x.cantidad),
        detalle: `${x.proporcion}%`,
      })),
    },
    {
      titulo: 'Packs y clases',
      filas: d?.tarifasYClases.map((x) => ({
        nombre: `${x.packTarifarioNombre} / ${x.claseCabina}`,
        valor: `${x.cantidadBoletos} boletos`,
        detalle: dinero(x.ingresosGenerados),
      })),
    },
  ]
})
</script>

<template>
  <section class="tarjetas-comerciales" aria-label="Desgloses comerciales">
    <article v-for="panel in paneles" :key="panel.titulo" class="tarjeta-comercial">
      <p class="tarjeta-comercial__titulo">{{ panel.titulo }}</p>
      <template v-if="!datos || !panel.filas?.length">
        <strong class="tarjeta-comercial__valor">—</strong>
        <small class="tarjeta-comercial__detalle">{{
          !datos ? 'Pendiente de consulta' : 'Sin resultados'
        }}</small>
      </template>
      <template v-else>
        <div v-for="(fila, i) in panel.filas" :key="i" class="tarjeta-comercial__fila">
          <strong class="tarjeta-comercial__valor">{{ fila.valor }}</strong>
          <small class="tarjeta-comercial__detalle">{{ fila.nombre }} · {{ fila.detalle }}</small>
        </div>
      </template>
    </article>
  </section>
</template>
