<script setup lang="ts">
import { computed } from 'vue'
import type { OpcionVuelo } from '../utils/tarifas'
import { beneficios, equipaje, nombreVuelo } from '../utils/tarifas'
import { duracion, fechaCorta, horaLocal, precioClp } from '../utils/formato'
import IconoBusqueda from './IconoBusqueda.vue'

const props = defineProps<{ opcion: OpcionVuelo, limite: number, bloqueado: boolean }>()
const emit = defineEmits<{ seleccionar: [opcion: OpcionVuelo] }>()
const seleccionados = defineModel<string[]>({ required: true })
const vuelo = computed(() => props.opcion.vuelo)
const seleccionada = computed(() => seleccionados.value.includes(props.opcion.id))
const nombres = ['Light', 'Plus', 'Top']
const columnas = computed(() => {
  const packs = new Set([...nombres, ...props.opcion.tarifas.map(t => t.pack.nombre)])
  return [...packs].map(nombre => ({
    nombre,
    tarifa: props.opcion.tarifas.find(t => t.pack.nombre === nombre),
  }))
})
const fechaSalida = computed(() => vuelo.value.horarioSalida.slice(0, 10))
const fechaLlegada = computed(() => vuelo.value.horarioLlegada.slice(0, 10))
</script>

<template>
  <li class="itinerario" :class="{ marcado: seleccionada }">
    <div class="itinerario__resumen">
      <details>
        <summary title="Ver itinerario">
          <span class="horario">
            <time :datetime="vuelo.horarioSalida">{{ horaLocal(vuelo.horarioSalida) }}</time>
            {{ vuelo.tramos[0]?.origenCodigoIata }}
            <span class="linea"><IconoBusqueda nombre="avion" /></span>
            {{ vuelo.tramos.at(-1)?.destinoCodigoIata }}
            <time :datetime="vuelo.horarioLlegada">
              {{ horaLocal(vuelo.horarioLlegada) }}
              <small v-if="fechaLlegada !== fechaSalida">{{ fechaCorta(fechaLlegada, false) }}</small>
            </time>
          </span>
          <span class="duracion">{{ duracion(vuelo.duracionTotalMinutos) }}
            <template v-if="vuelo.aeropuertoEscalaIata"> · vía {{ vuelo.aeropuertoEscalaIata }}</template>
          </span>
          <span class="insignia" :class="{ conexion: vuelo.cantidadEscalas }">
            {{ vuelo.cantidadEscalas ? '1 conexión' : 'Directo' }}
          </span>
          <span class="solo-lectores">Ver itinerario</span>
        </summary>
        <div v-for="tramo in vuelo.tramos" :key="tramo.vueloId" class="tramo">
          <strong>{{ tramo.codigoVuelo }}</strong>
          <span>{{ tramo.origenCodigoIata }} {{ fechaCorta(tramo.salidaProgramada.slice(0, 10)) }} {{ horaLocal(tramo.salidaProgramada) }}
            → {{ tramo.destinoCodigoIata }} {{ fechaCorta(tramo.llegadaProgramada.slice(0, 10)) }} {{ horaLocal(tramo.llegadaProgramada) }}</span>
        </div>
      </details>
      <label class="comparar">
        <input v-model="seleccionados" type="checkbox" :value="opcion.id" :disabled="bloqueado && !seleccionada"
          :aria-label="'Comparar vuelo ' + nombreVuelo(vuelo) + ', ' + vuelo.tramos.map(t => t.codigoVuelo).join(' / ')" />
        Comparar
      </label>
    </div>
    <div class="tarifas">
      <div v-for="{ nombre, tarifa } in columnas" :key="nombre" class="tarifa" :class="{ agotada: !tarifa }">
        <span>{{ nombre }}</span>
        <template v-if="tarifa">
          <strong>{{ precioClp(tarifa.precioPorPasajero) }}</strong>
          <ul>
            <li>{{ equipaje(tarifa.pack) }}</li>
            <li v-for="beneficio in beneficios(tarifa.pack)" :key="beneficio">{{ beneficio }}</li>
          </ul>
          <button type="button" class="boton-primario" :disabled="tarifa.precioPorPasajero > limite"
            :aria-label="'Seleccionar ' + nombre + ', ' + nombreVuelo(vuelo)"
            @click="emit('seleccionar', { ...opcion, tarifa })">
            {{ tarifa.precioPorPasajero > limite ? 'Excede el máximo' : 'Seleccionar' }}
          </button>
        </template>
        <template v-else>
          <strong>—</strong>
          <p>Sin disponibilidad en esta clase.</p>
          <button class="boton-primario" type="button" disabled>No disponible</button>
        </template>
      </div>
    </div>
  </li>
</template>
