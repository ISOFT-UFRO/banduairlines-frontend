<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { CLASES_CABINA } from '../../constants/busqueda/tarifas'
import type { Aeropuerto } from '../../services/busqueda/vuelos'
import type { PasajerosBusqueda } from '../../types/busqueda/pasajeros'
import type { ClaseCabina } from '../../types/busqueda/tarifas'
import { diaDeViaje, etiquetaPasajeros, fechaCorta } from '../../utils/busqueda/formato'
import { resumenPasajeros } from '../../utils/busqueda/pasajeros'
import IconoBusqueda from './IconoBusqueda.vue'
import SelectorPasajeros from './SelectorPasajeros.vue'

const props = defineProps<{
  aeropuertos: Aeropuerto[]
  cargando: boolean
  buscando: boolean
  error: string
  errorAeropuertos: string
}>()
const emit = defineEmits<{ buscar: [], reintentar: [], editar: [] }>()
const origen = defineModel<string>('origen', { required: true })
const destino = defineModel<string>('destino', { required: true })
const ida = defineModel<string>('ida', { required: true })
const vuelta = defineModel<string>('vuelta', { required: true })
const redondo = defineModel<boolean>('redondo', { required: true })
const pasajeros = defineModel<PasajerosBusqueda>('pasajeros', { required: true })
const cabina = defineModel<ClaseCabina>('cabina', { required: true })
const panel = ref<HTMLDetailsElement>()
const aviso = ref<HTMLDialogElement>()
const disponible = computed(() => props.aeropuertos.length >= 2)
const textoFechas = computed(() => {
  if (!redondo.value) return ida.value ? fechaCorta(ida.value) : 'Elige fecha'
  if (!ida.value || !vuelta.value) return 'Ida – Vuelta'
  return fechaCorta(ida.value, false) + ' – ' + fechaCorta(vuelta.value, false)
})

function intercambiar() {
  const anterior = origen.value
  origen.value = destino.value
  destino.value = anterior
  emit('editar')
}

function cerrar(devolverFoco = false) {
  if (!panel.value) return
  panel.value.open = false
  if (devolverFoco) panel.value.querySelector('summary')?.focus()
  panel.value = undefined
}

function alAbrir(evento: Event) {
  const actual = evento.currentTarget
  if (!(actual instanceof HTMLDetailsElement)) return
  if (actual.open) panel.value = actual
  else if (panel.value === actual) panel.value = undefined
}

function cerrarFuera(evento: Event) {
  if (evento.target instanceof Node && !panel.value?.contains(evento.target)) cerrar()
}
onMounted(() => {
  document.addEventListener('pointerdown', cerrarFuera)
  document.addEventListener('focusin', cerrarFuera)
})
onUnmounted(() => {
  document.removeEventListener('pointerdown', cerrarFuera)
  document.removeEventListener('focusin', cerrarFuera)
})
</script>

<template>
  <nav class="productos" aria-label="Productos">
    <a href="#buscar-vuelos" aria-current="page">Vuelos</a>
    <button type="button" aria-haspopup="dialog" @click="aviso?.showModal()">Paquetes</button>
    <a href="#destinos">Ofertas</a>
  </nav>
  <dialog ref="aviso" class="modal" aria-labelledby="titulo-paquetes">
    <h2 id="titulo-paquetes">Paquetes</h2>
    <p>Los paquetes de viaje todavía no están disponibles.</p>
    <form method="dialog"><button class="boton-primario" autofocus>Cerrar</button></form>
  </dialog>
  <form id="buscar-vuelos" class="formulario-vuelos" aria-label="Buscar vuelos" novalidate
    @submit.prevent="cerrar(); emit('buscar')" @input="emit('editar')" @keydown.esc="cerrar(true)">
    <div class="controles">
      <fieldset class="tipo-viaje" :disabled="buscando">
        <legend class="solo-lectores">Tipo de viaje</legend>
        <label><input v-model="redondo" type="radio" name="viaje" :value="true" />Ida y vuelta</label>
        <label><input v-model="redondo" type="radio" name="viaje" :value="false" />Solo ida</label>
      </fieldset>
      <details class="promo" name="panel" @toggle="alAbrir">
        <summary class="boton-enlace"><IconoBusqueda nombre="etiqueta" />Tengo código promocional</summary>
        <div class="panel">La búsqueda muestra tarifas de catálogo. Los códigos promocionales aún no están habilitados.</div>
      </details>
    </div>

    <fieldset class="campos" :disabled="buscando">
      <legend class="solo-lectores">Datos del viaje</legend>
      <div class="ruta">
        <label class="campo">
          <span>Desde</span>
          <span class="control">
            <IconoBusqueda nombre="origen" />
            <select v-model="origen" required :disabled="!disponible">
              <option value="" disabled>Elige ciudad</option>
              <option v-for="a in aeropuertos" :key="a.id" :value="a.codigoIata">{{ a.ciudad }} ({{ a.codigoIata }})</option>
            </select>
          </span>
        </label>
        <button type="button" class="intercambiar" aria-label="Intercambiar origen y destino"
          title="Intercambiar origen y destino" :disabled="!disponible" @click="intercambiar">
          <IconoBusqueda nombre="cambiar" />
        </button>
        <label class="campo">
          <span>Hacia</span>
          <span class="control">
            <IconoBusqueda nombre="destino" />
            <select v-model="destino" required :disabled="!disponible">
              <option value="" disabled>Elige ciudad</option>
              <option v-for="a in aeropuertos" :key="a.id" :value="a.codigoIata">{{ a.ciudad }} ({{ a.codigoIata }})</option>
            </select>
          </span>
        </label>
      </div>
      <details class="fechas" name="panel" @toggle="alAbrir">
        <summary class="campo">
          <span>{{ redondo ? 'Fechas' : 'Fecha de ida' }}</span>
          <span class="control"><IconoBusqueda nombre="calendario" />{{ textoFechas }}</span>
        </summary>
        <div class="panel">
          <label class="campo">Fecha de ida
            <input v-model="ida" type="date" required :min="diaDeViaje()" />
          </label>
          <label v-if="redondo" class="campo">Fecha de vuelta
            <input v-model="vuelta" type="date" required :min="ida || diaDeViaje()" />
          </label>
          <button class="boton-primario" type="button" @click="cerrar(true)">Listo</button>
        </div>
      </details>
      <details class="pasajeros" name="panel" @toggle="alAbrir">
        <summary class="campo">
          <span>Pasajeros</span>
          <span class="control" :title="resumenPasajeros(pasajeros)">{{ etiquetaPasajeros(pasajeros) }}<IconoBusqueda nombre="chevron" /></span>
        </summary>
        <div class="panel">
          <SelectorPasajeros v-model="pasajeros" @update:model-value="emit('editar')" />
          <label class="campo">Clase de cabina
            <select v-model="cabina">
              <option v-for="{ clase, etiqueta } in CLASES_CABINA" :key="clase" :value="clase">{{ etiqueta }}</option>
            </select>
          </label>
          <button class="boton-primario" type="button" @click="cerrar(true)">Listo</button>
        </div>
      </details>
      <button type="submit" class="boton-primario buscar" :disabled="!disponible || buscando" aria-label="Buscar vuelos">
        {{ buscando ? 'Buscando…' : 'Buscar' }}
      </button>
    </fieldset>
    <p v-if="cargando" class="aviso" role="status">Cargando aeropuertos…</p>
    <p v-else-if="errorAeropuertos" class="aviso" role="alert">
      {{ errorAeropuertos }} <button class="boton-enlace" type="button" @click="emit('reintentar')">Reintentar</button>
    </p>
    <p v-if="error" class="aviso" role="alert">{{ error }}</p>
  </form>
</template>
