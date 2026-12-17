<script setup lang="ts">
import type { EstadisticasComercialesResponse } from '../../types/reportes/reportes.types.ts'
import '../../styles/reportes.css'

defineProps<{ datos: EstadisticasComercialesResponse | null }>()

const dinero = (n: number) =>
  new Intl.NumberFormat('es-CL', {
    style: 'currency',
    currency: 'CLP',
  }).format(n)
</script>

<template>
  <section class="tarjetas-comerciales" aria-label="Indicadores comerciales">
    <article class="tarjeta-comercial">
      <p class="tarjeta-comercial__titulo">Total de ventas</p>
      <strong class="tarjeta-comercial__valor">{{
        datos ? datos.totalVentas.toLocaleString('es-CL') : '—'
      }}</strong>
      <small class="tarjeta-comercial__detalle">Ventas del período</small>
    </article>
    <article class="tarjeta-comercial">
      <p class="tarjeta-comercial__titulo">Ingresos totales</p>
      <strong class="tarjeta-comercial__valor">{{
        datos ? dinero(datos.ingresosTotales) : '—'
      }}</strong>
      <small class="tarjeta-comercial__detalle">Ingresos del período</small>
    </article>
    <article class="tarjeta-comercial">
      <p class="tarjeta-comercial__titulo">Ocupación de asientos</p>
      <strong class="tarjeta-comercial__valor">{{
        !datos
          ? '—'
          : datos.ocupacionAsientos.capacidadAsientos > 0
            ? `${datos.ocupacionAsientos.porcentajeOcupacion.toFixed(1)}%`
            : 'No disponible'
      }}</strong>
      <small class="tarjeta-comercial__detalle">{{
        datos ? datos.ocupacionAsientos.asientosOcupados : '—'
      }} asientos ocupados</small>
    </article>
  </section>
</template>
