<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { consultarAeronave, listarRutasActivas, modificarVuelo, programarVuelo } from '../../services/busqueda/programacionService'
import type { AeronaveAdmin, BorradorProgramacion, RutaAdmin, VueloProgramado } from '../../types/busqueda/programacion'

const props = defineProps<{
  vueloId?: number
  inicial?: BorradorProgramacion
  rutaIata?: { origen: string, destino: string }
}>()

const emit = defineEmits<{ guardado: [vuelo: VueloProgramado], cancelar: [] }>()

const vacio = (): BorradorProgramacion => ({ codigoVuelo: '', rutaId: '', aeronaveId: '', salida: '', llegada: '' })
const borrador = ref<BorradorProgramacion>({ ...vacio(), ...props.inicial })
const rutas = ref<RutaAdmin[]>([])
const aeronave = ref<AeronaveAdmin>()
const errorAeronave = ref('')
const errorGeneral = ref('')
const cargandoRutas = ref(true)
const verificando = ref(false)
const guardando = ref(false)
const intento = ref(false)
let carga: AbortController | undefined

const edicion = computed(() => props.vueloId !== undefined)
const ruta = computed(() => rutas.value.find(r => r.id === borrador.value.rutaId))

const errores = computed(() => {
  const b = borrador.value
  const lista: Record<string, string> = {}
  if (!b.codigoVuelo.trim()) lista.codigoVuelo = 'Ingresa el código de vuelo.'
  else if (b.codigoVuelo.trim().length > 10) lista.codigoVuelo = 'Máximo 10 caracteres.'
  if (b.rutaId === '') lista.rutaId = 'Selecciona una ruta.'
  if (b.aeronaveId === '') lista.aeronaveId = 'Ingresa el ID de la aeronave.'
  else if (!aeronave.value || aeronave.value.id !== b.aeronaveId) lista.aeronaveId = 'Verifica la aeronave antes de guardar.'
  else if (aeronave.value.estado !== 'ACTIVA') lista.aeronaveId = 'La aeronave no está activa.'
  if (!b.salida) lista.salida = 'Indica la salida.'
  else if (new Date(b.salida) <= new Date()) lista.salida = 'La salida debe ser futura.'
  if (!b.llegada) lista.llegada = 'Indica la llegada.'
  else if (b.salida && new Date(b.llegada) <= new Date(b.salida)) lista.llegada = 'La llegada debe ser posterior a la salida.'
  return lista
})

const duracionMinutos = computed(() => {
  const { salida, llegada } = borrador.value
  if (!salida || !llegada) return 0
  return Math.round((new Date(llegada).getTime() - new Date(salida).getTime()) / 60000)
})

const textoDuracion = computed(() => {
  const m = duracionMinutos.value
  if (m <= 0) return ''
  return (m >= 60 ? Math.floor(m / 60) + ' h ' : '') + (m % 60 ? (m % 60) + ' min' : '').trim()
})

function etiquetaRuta(r: RutaAdmin) {
  return r.origenCiudad + ' (' + r.origenCodigoIata + ') → ' + r.destinoCiudad + ' (' + r.destinoCodigoIata + ')'
}

async function cargarRutas() {
  carga?.abort()
  const actual = new AbortController()
  carga = actual
  cargandoRutas.value = true
  errorGeneral.value = ''
  try {
    const lista = await listarRutasActivas(actual.signal)
    if (actual.signal.aborted) return
    rutas.value = lista
    if (props.rutaIata && borrador.value.rutaId === '') {
      const coincide = lista.find(r => r.origenCodigoIata === props.rutaIata?.origen && r.destinoCodigoIata === props.rutaIata?.destino)
      if (coincide) borrador.value.rutaId = coincide.id
    }
  } catch (e) {
    if (!actual.signal.aborted) errorGeneral.value = e instanceof Error ? e.message : 'No se pudieron cargar las rutas.'
  } finally {
    if (!actual.signal.aborted) cargandoRutas.value = false
  }
}

async function verificarAeronave() {
  const id = borrador.value.aeronaveId
  aeronave.value = undefined
  errorAeronave.value = ''
  if (id === '' || !Number.isInteger(id) || id <= 0) {
    errorAeronave.value = 'Ingresa un ID válido.'
    return
  }
  verificando.value = true
  try {
    aeronave.value = await consultarAeronave(id)
  } catch (e) {
    errorAeronave.value = e instanceof Error ? e.message : 'No se pudo consultar la aeronave.'
  } finally {
    verificando.value = false
  }
}

watch(() => borrador.value.aeronaveId, () => { aeronave.value = undefined; errorAeronave.value = '' })

function datos() {
  const b = borrador.value
  const completo = (valor: string) => (valor.length === 16 ? valor + ':00' : valor)
  return {
    codigoVuelo: b.codigoVuelo.trim().toUpperCase(),
    rutaId: Number(b.rutaId),
    aeronaveId: Number(b.aeronaveId),
    salidaProgramada: completo(b.salida),
    llegadaProgramada: completo(b.llegada),
  }
}

async function guardar() {
  intento.value = true
  errorGeneral.value = ''
  if (Object.keys(errores.value).length) return
  guardando.value = true
  try {
    const vuelo = edicion.value && props.vueloId !== undefined
      ? await modificarVuelo(props.vueloId, datos())
      : await programarVuelo(datos())
    emit('guardado', vuelo)
  } catch (e) {
    errorGeneral.value = e instanceof Error ? e.message : 'No se pudo guardar el vuelo.'
  } finally {
    guardando.value = false
  }
}

onMounted(cargarRutas)
onUnmounted(() => carga?.abort())
</script>

<template>
  <form class="pv-formulario" novalidate @submit.prevent="guardar">
    <div v-if="errorGeneral" role="alert" class="pv-alerta">{{ errorGeneral }}</div>

    <label class="pv-campo">
      <span>Código de vuelo</span>
      <input v-model="borrador.codigoVuelo" maxlength="10" autocomplete="off" placeholder="BA100"
        :aria-invalid="intento && !!errores.codigoVuelo" />
      <small v-if="intento && errores.codigoVuelo" class="pv-error">{{ errores.codigoVuelo }}</small>
    </label>

    <label class="pv-campo">
      <span>Ruta</span>
      <select v-model="borrador.rutaId" :disabled="cargandoRutas" :aria-invalid="intento && !!errores.rutaId">
        <option value="" disabled>{{ cargandoRutas ? 'Cargando rutas…' : 'Selecciona una ruta' }}</option>
        <option v-for="r in rutas" :key="r.id" :value="r.id">{{ etiquetaRuta(r) }}</option>
      </select>
      <small v-if="ruta?.duracionMin" class="pv-ayuda">Duración estándar de la ruta: {{ ruta.duracionMin }} min</small>
      <small v-if="intento && errores.rutaId" class="pv-error">{{ errores.rutaId }}</small>
    </label>

    <div class="pv-campo">
      <label for="pv-aeronave">Aeronave (ID)</label>
      <div class="pv-fila">
        <input id="pv-aeronave" v-model.number="borrador.aeronaveId" type="number" min="1" inputmode="numeric"
          :aria-invalid="intento && !!errores.aeronaveId" @keydown.enter.prevent="verificarAeronave" />
        <button type="button" class="pv-boton-borde" :disabled="verificando" @click="verificarAeronave">
          {{ verificando ? 'Verificando…' : 'Verificar' }}
        </button>
      </div>
      <small v-if="aeronave" class="pv-ayuda" :class="{ 'pv-error': aeronave.estado !== 'ACTIVA' }">
        {{ aeronave.matricula }} · {{ aeronave.modelo }} · {{ aeronave.totalAsientos }} asientos · {{ aeronave.estado }}
      </small>
      <small v-if="errorAeronave" class="pv-error">{{ errorAeronave }}</small>
      <small v-else-if="intento && errores.aeronaveId" class="pv-error">{{ errores.aeronaveId }}</small>
    </div>

    <div class="pv-doble">
      <label class="pv-campo">
        <span>Salida</span>
        <input v-model="borrador.salida" type="datetime-local" :aria-invalid="intento && !!errores.salida" />
        <small v-if="intento && errores.salida" class="pv-error">{{ errores.salida }}</small>
      </label>
      <label class="pv-campo">
        <span>Llegada</span>
        <input v-model="borrador.llegada" type="datetime-local" :aria-invalid="intento && !!errores.llegada" />
        <small v-if="textoDuracion" class="pv-ayuda">Duración: {{ textoDuracion }}</small>
        <small v-if="intento && errores.llegada" class="pv-error">{{ errores.llegada }}</small>
      </label>
    </div>

    <div class="pv-acciones">
      <button type="button" class="pv-boton-borde" @click="emit('cancelar')">Cancelar</button>
      <button type="submit" class="pv-boton" :disabled="guardando">
        {{ guardando ? 'Guardando…' : edicion ? 'Guardar cambios' : 'Programar vuelo' }}
      </button>
    </div>
  </form>
</template>

<style scoped>
.pv-formulario { display: grid; gap: 18px; text-align: left; }
.pv-campo { display: grid; align-content: start; gap: 6px; font-size: .8rem; font-weight: 650; color: #33415f; }
.pv-campo input, .pv-campo select { min-height: 42px; padding: 0 12px; border: 1px solid #c9d3e6; border-radius: 8px; background: #fff; font: inherit; font-weight: 500; color: #142647; }
.pv-campo input[aria-invalid='true'], .pv-campo select[aria-invalid='true'] { border-color: #c0392b; }
.pv-fila { display: flex; gap: 10px; }
.pv-fila input { flex: 1; }
.pv-doble { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.pv-ayuda { font-weight: 500; color: #51607d; }
.pv-error { font-weight: 600; color: #b3261e; }
.pv-alerta { padding: 12px 14px; border: 1px solid #f1b4b4; border-radius: 8px; background: #fdecec; color: #991b1b; font-size: .85rem; }
.pv-acciones { display: flex; justify-content: flex-end; gap: 12px; margin-top: 4px; }
.pv-boton { min-height: 42px; padding: 0 22px; border: 0; border-radius: 8px; background: #1452cc; color: #fff; font-weight: 720; }
.pv-boton:hover:not(:disabled) { background: #0b43b0; }
.pv-boton:disabled { opacity: .6; }
.pv-boton-borde { min-height: 42px; padding: 0 18px; border: 1.5px solid #1452cc; border-radius: 8px; background: #fff; color: #1452cc; font-weight: 720; }
@media (max-width: 640px) { .pv-doble { grid-template-columns: 1fr; } }
</style>
