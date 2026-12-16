<script setup lang="ts">
// Entrada única del flujo de compra (R-01 a R-05). Decide qué paso mostrar según el hash de la URL
// y lo que ya se completó: nadie entra a un paso sin haber terminado el anterior.

import { computed, watch } from 'vue'

import '../../styles/reserva.css'
import { NUMERO_PASO, PASOS, usarNavegacion, type Paso } from '../../composables/reservas/navegacion'
import { useReservaStore } from '../../composables/reservas/reserva'
import { seleccionDesdeQuery } from '../../utils/reservas/seleccion'
import AsientosView from './AsientosView.vue'
import EquipajeView from './EquipajeView.vue'
import PasajerosView from './PasajerosView.vue'
import ResumenView from './ResumenView.vue'
import RevisarVueloView from './RevisarVueloView.vue'

const reserva = useReservaStore()
const { route, pasoEnUrl, irAPaso } = usarNavegacion()

const pasoVisible = computed<Paso>(() => {
  // Una selección nueva desde Búsqueda siempre parte en "Revisa tu vuelo".
  if (seleccionDesdeQuery(route.query)) return 'vuelo'
  const pedido = pasoEnUrl.value
  if (pedido === 'vuelo' || !reserva.hayReserva) return 'vuelo'
  if (reserva.puedeAcceder(NUMERO_PASO[pedido])) return pedido
  // Paso más avanzado al que sí se puede entrar.
  return PASOS[Math.min(reserva.pasoMaximo + 1, PASOS.length - 1)] ?? 'pasajeros'
})

// Si la URL pide un paso no permitido, se corrige sin dejar entrada en el historial.
watch(
  pasoVisible,
  (paso) => {
    if (paso !== pasoEnUrl.value) irAPaso(paso, true)
  },
  { immediate: true },
)

const vistas = {
  vuelo: RevisarVueloView,
  pasajeros: PasajerosView,
  asientos: AsientosView,
  equipaje: EquipajeView,
  resumen: ResumenView,
}
</script>

<template>
  <div class="modulo-reservas">
    <component :is="vistas[pasoVisible]" :key="pasoVisible" />
  </div>
</template>
