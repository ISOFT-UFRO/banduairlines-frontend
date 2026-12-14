<script setup lang="ts">
// Entrada única del flujo de compra (R-01 a R-05). Decide qué paso mostrar según el hash de la URL
// y lo que ya se completó: nadie entra a un paso sin haber terminado el anterior.

import { computed, watch } from 'vue'

import '../estilos/reserva.css'
import { NUMERO_PASO, PASOS, irAPaso, leerQuery, pasoEnUrl, type Paso } from '../estado/navegacion'
import { useReservaStore } from '../estado/reserva'
import { seleccionDesdeQuery } from '../utils/seleccion'
import AsientosView from '../views/AsientosView.vue'
import EquipajeView from '../views/EquipajeView.vue'
import PasajerosView from '../views/PasajerosView.vue'
import ResumenView from '../views/ResumenView.vue'
import RevisarVueloView from '../views/RevisarVueloView.vue'

const reserva = useReservaStore()

// Una selección nueva desde Búsqueda siempre parte en "Revisa tu vuelo".
if (seleccionDesdeQuery(leerQuery())) irAPaso('vuelo', true)

const pasoVisible = computed<Paso>(() => {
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
