<script setup lang="ts">
import { computed, ref } from 'vue'
import type { PasajerosBusqueda } from '../../types/busqueda/pasajeros'
import type { ClaseCabina } from '../../types/busqueda/tarifas'
import type { OpcionVuelo } from '../../utils/busqueda/tarifas'
import { beneficiosPack, claveCabina, etiquetaCabina, nombreVuelo } from '../../utils/busqueda/tarifas'
import { duracion, fechaCorta, horaLocal, precioClp } from '../../utils/busqueda/formato'
import DisponibilidadCabinas from './DisponibilidadCabinas.vue'
import IconoBusqueda from './IconoBusqueda.vue'

const props = defineProps<{ opcion: OpcionVuelo, pasajeros: PasajerosBusqueda, cabinaActual: ClaseCabina, limite: number, bloqueado: boolean }>()
const emit = defineEmits<{ seleccionar: [opcion: OpcionVuelo], elegirCabina: [clase: ClaseCabina] }>()
const seleccionados = defineModel<string[]>({ required: true })
const detalleAbierto = ref(false)
const vuelo = computed(() => props.opcion.vuelo)
const seleccionada = computed(() => seleccionados.value.includes(props.opcion.id))
const nombres = ['Light', 'Plus', 'Top']
const columnas = computed(() => {
  const tarifas = props.opcion.tarifas
  const nombresExtra = tarifas.map(t => t.pack.nombre.trim()).filter(nombre =>
    !nombres.some(base => base.toLowerCase() === nombre.toLowerCase()))
  return [...new Set([...nombres, ...nombresExtra])].map(nombre => {
    const tarifa = tarifas.find(t => t.pack.nombre.trim().toLowerCase() === nombre.toLowerCase())
    const clave = tarifa ? claveCabina(tarifa) : ''
    return { nombre, tarifa, cabinasMixtas: clave.includes('+') ? etiquetaCabina(clave) : '' }
  })
})
const fechaSalida = computed(() => vuelo.value.horarioSalida.slice(0, 10))
const fechaLlegada = computed(() => vuelo.value.horarioLlegada.slice(0, 10))
</script>

<template>
  <li class="itinerario" :class="{ marcado: seleccionada }">
    <div class="itinerario__resumen">
      <details @toggle="detalleAbierto = ($event.currentTarget as HTMLDetailsElement).open">
        <summary title="Ver itinerario y disponibilidad">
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
          <span class="solo-lectores">Ver itinerario y disponibilidad</span>
        </summary>
        <template v-if="detalleAbierto">
          <div v-for="(tramo, indice) in vuelo.tramos" :key="tramo.vueloId" class="tramo">
            <div class="tramo__horario">
              <strong>{{ tramo.codigoVuelo }}</strong>
              <span>{{ tramo.origenCiudad }} ({{ tramo.origenCodigoIata }}) → {{ tramo.destinoCiudad }} ({{ tramo.destinoCodigoIata }})</span>
              <span>
                {{ fechaCorta(tramo.salidaProgramada.slice(0, 10)) }} {{ horaLocal(tramo.salidaProgramada) }}
                → {{ fechaCorta(tramo.llegadaProgramada.slice(0, 10)) }} {{ horaLocal(tramo.llegadaProgramada) }}
                · {{ duracion(tramo.duracionMinutos) }}
                <template v-if="tramo.aeronaveModelo"> · {{ tramo.aeronaveModelo }}</template>
              </span>
            </div>
            <DisponibilidadCabinas :vuelo-id="tramo.vueloId" :pasajeros="pasajeros" :cabina-actual="cabinaActual"
              @elegir-cabina="emit('elegirCabina', $event)" />
            <p v-if="indice === 0 && vuelo.tiempoEscalaMinutos != null && vuelo.aeropuertoEscalaIata">
              Conexión en {{ vuelo.ciudadEscala || vuelo.aeropuertoEscalaIata }} · {{ duracion(vuelo.tiempoEscalaMinutos) }}
            </p>
          </div>
        </template>
      </details>
      <label class="comparar">
        <input v-model="seleccionados" type="checkbox" :value="opcion.id" :disabled="bloqueado && !seleccionada"
          :aria-label="'Comparar vuelo ' + nombreVuelo(vuelo) + ', ' + vuelo.tramos.map(t => t.codigoVuelo).join(' / ')" />
        Comparar
      </label>
    </div>
    <div class="tarifas">
      <div v-for="{ nombre, tarifa, cabinasMixtas } in columnas" :key="nombre" class="tarifa" :class="{ agotada: !tarifa }">
        <span>{{ nombre }}</span>
        <template v-if="tarifa">
          <strong>{{ precioClp(tarifa.precioPorPasajero) }}</strong>
          <p v-if="cabinasMixtas" class="tarifa__cabinas">{{ cabinasMixtas }}</p>
          <ul>
            <li v-for="{ incluido, texto } in beneficiosPack(tarifa.pack)" :key="texto" :class="{ 'tarifa__beneficio--no': !incluido }">
              {{ texto }}
            </li>
          </ul>
          <button type="button" class="boton-primario" :disabled="tarifa.precioPorPasajero > limite"
            :aria-label="'Seleccionar ' + nombre + ' en ' + etiquetaCabina(claveCabina(tarifa)) + ', ' + nombreVuelo(vuelo)"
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
