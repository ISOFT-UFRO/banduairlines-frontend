<script setup lang="ts">
import { computed } from 'vue'

import { useReservaStore } from '../../composables/reservas/reserva'
import {
  formatearClp,
  formatearFechaCorta,
  formatearHora,
  formatearPeso,
  textoPasajeros,
} from '../../utils/reservas/formato'

const reserva = useReservaStore()

const datos = computed(() => reserva.reserva)
const primero = computed(() => datos.value?.itinerario[0])
const tramosIda = computed(() => {
  const itinerario = datos.value?.itinerario ?? []
  return itinerario.filter((t) => t.sentido === itinerario[0]?.sentido)
})
const ultimo = computed(() => tramosIda.value.at(-1))
const idaYVuelta = computed(() => (datos.value?.itinerario.length ?? 0) > tramosIda.value.length)

const lineas = computed(() => reserva.total?.lineas ?? [])
const tiene = (concepto: string) => lineas.value.some((l) => l.concepto === concepto)

const codigosAsientos = computed(() =>
  reserva.pasajeros.flatMap((p) => Object.values(p.asientos)).join(', '),
)
</script>

<template>
  <aside v-if="datos && primero && ultimo && reserva.total" class="resumen-viaje" aria-label="Resumen de tu viaje">
    <p class="sobretitulo">TU VIAJE</p>
    <h2>{{ primero.origen }} {{ idaYVuelta ? '⇄' : '→' }} {{ ultimo.destino }}</h2>
    <p class="detalle">
      {{ formatearFechaCorta(primero.salidaProgramada) }} · {{ primero.codigoVuelo }} ·
      {{ formatearHora(primero.salidaProgramada) }} – {{ formatearHora(ultimo.llegadaProgramada) }}
    </p>
    <p class="detalle">{{ textoPasajeros(datos.cantidadPasajeros) }} · Tarifa {{ datos.pack }}</p>

    <dl class="lineas">
      <div v-for="linea in lineas" :key="linea.concepto" :class="{ descuento: linea.concepto === 'DESCUENTO' }">
        <dt>
          {{ linea.descripcion }}<template v-if="linea.concepto === 'ASIENTOS' && codigosAsientos">
            ({{ codigosAsientos }})</template
          >
        </dt>
        <dd>{{ linea.montoCLP === 0 ? 'Sin costo' : formatearPeso(linea.montoCLP) }}</dd>
      </div>
      <!-- El asiento estándar no se cobra, así que el backend no envía línea ASIENTOS aunque ya esté elegido. -->
      <div v-if="!tiene('ASIENTOS')" :class="{ pendiente: !codigosAsientos }">
        <dt>Asientos<template v-if="codigosAsientos"> ({{ codigosAsientos }})</template></dt>
        <dd>{{ codigosAsientos ? 'Sin costo' : 'Por elegir' }}</dd>
      </div>
      <div v-if="!tiene('EQUIPAJE') && !tiene('SERVICIOS')" class="pendiente">
        <dt>Equipaje</dt>
        <dd>Por elegir</dd>
      </div>
    </dl>

    <p class="total">
      <span>Total</span>
      <strong>{{ formatearClp(reserva.total.totalCLP) }}</strong>
    </p>
  </aside>
</template>

<style scoped>
.resumen-viaje {
  background: var(--color-bg-surface);
  border-radius: var(--bandu-radio-panel);
  padding: 1.25rem;
  position: sticky;
  top: 1rem;
  margin-top: 2rem;
}

.sobretitulo {
  margin: 0;
  font-size: var(--font-size-2xs);
  letter-spacing: var(--letter-spacing-wide);
  color: var(--color-texto-suave);
}

h2 {
  margin: 0.2rem 0 0.4rem;
  font-size: var(--font-size-md);
}

.detalle {
  margin: 0;
  font-size: var(--font-size-xs);
  color: var(--color-texto-suave);
}

.lineas {
  margin: 1rem 0 0;
  padding-top: 0.75rem;
  border-top: 1px solid var(--color-borde);
  display: grid;
  gap: 0.45rem;
  font-size: var(--font-size-xs);
}

.lineas div {
  display: flex;
  justify-content: space-between;
  gap: 0.75rem;
}

dt,
dd {
  margin: 0;
}

.pendiente {
  color: var(--color-texto-suave);
}

.descuento dd {
  color: var(--color-exito);
}

.total {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin: 0.9rem 0 0;
  padding-top: 0.75rem;
  border-top: 1px solid var(--color-borde);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
}

.total strong {
  color: var(--bandu-azul);
  font-size: var(--font-size-lg);
}
</style>
