<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import FormularioProgramacion from '../../../components/busqueda/FormularioProgramacion.vue'
import { buscarVuelosProgramados, listarAeropuertos } from '../../../services/busqueda/programacionService'
import type { AeropuertoAdmin, BorradorProgramacion, VueloEncontrado, VueloProgramado } from '../../../types/busqueda/programacion'

const router = useRouter()
const volver = () => router.push('/administracion')

const aeropuertos = ref<AeropuertoAdmin[]>([])
const origenId = ref<number | ''>('')
const destinoId = ref<number | ''>('')
const fecha = ref('')
const resultados = ref<VueloEncontrado[]>()
const elegido = ref<VueloEncontrado>()
const guardado = ref<VueloProgramado>()
const error = ref('')
const buscando = ref(false)
let carga: AbortController | undefined

const puedeBuscar = computed(() => origenId.value !== '' && destinoId.value !== '' && origenId.value !== destinoId.value && !!fecha.value)

const inicial = computed<BorradorProgramacion | undefined>(() => elegido.value && ({
  codigoVuelo: elegido.value.codigoVuelo,
  rutaId: '',
  aeronaveId: '',
  salida: elegido.value.salidaProgramada.slice(0, 16),
  llegada: elegido.value.llegadaProgramada.slice(0, 16),
}))

const hora = (valor: string) => valor.replace('T', ' ').slice(0, 16)

onMounted(async () => {
  const actual = new AbortController()
  carga = actual
  try {
    aeropuertos.value = await listarAeropuertos(actual.signal)
  } catch (e) {
    if (!actual.signal.aborted) error.value = e instanceof Error ? e.message : 'No se pudieron cargar los aeropuertos.'
  }
})
onUnmounted(() => carga?.abort())

async function buscar() {
  if (!puedeBuscar.value) return
  buscando.value = true
  error.value = ''
  resultados.value = undefined
  try {
    resultados.value = await buscarVuelosProgramados(Number(origenId.value), Number(destinoId.value), fecha.value)
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'No se pudo buscar vuelos.'
  } finally {
    buscando.value = false
  }
}
</script>

<template>
  <section class="mv-pagina">
    <header>
      <h1>Modificar vuelo</h1>
      <p>Busca el vuelo por ruta y fecha, elígelo y actualiza su programación.</p>
    </header>

    <div v-if="guardado" class="mv-tarjeta mv-exito" role="status">
      <h2>Vuelo {{ guardado.codigoVuelo }} actualizado</h2>
      <p>{{ guardado.origenCodigoIata }} → {{ guardado.destinoCodigoIata }} · {{ hora(guardado.salidaProgramada) }} – {{ hora(guardado.llegadaProgramada) }} · {{ guardado.aeronaveMatricula }}</p>
      <div class="mv-acciones">
        <button type="button" class="mv-boton-borde" @click="volver()">Volver</button>
        <button type="button" class="mv-boton" @click="guardado = undefined; elegido = undefined">Modificar otro vuelo</button>
      </div>
    </div>

    <div v-else-if="elegido" class="mv-tarjeta">
      <p class="mv-aviso">Editando {{ elegido.codigoVuelo }} ({{ elegido.origen.codigoIata }} → {{ elegido.destino.codigoIata }}). Vuelve a indicar la aeronave: la búsqueda no la informa.</p>
      <FormularioProgramacion :vuelo-id="elegido.id" :inicial="inicial"
        :ruta-iata="{ origen: elegido.origen.codigoIata, destino: elegido.destino.codigoIata }"
        @guardado="guardado = $event" @cancelar="elegido = undefined" />
    </div>

    <template v-else>
      <form class="mv-tarjeta mv-busqueda" @submit.prevent="buscar">
        <label>Origen
          <select v-model="origenId"><option value="" disabled>Selecciona</option>
            <option v-for="a in aeropuertos" :key="a.id" :value="a.id">{{ a.ciudad }} ({{ a.codigoIata }})</option></select>
        </label>
        <label>Destino
          <select v-model="destinoId"><option value="" disabled>Selecciona</option>
            <option v-for="a in aeropuertos" :key="a.id" :value="a.id">{{ a.ciudad }} ({{ a.codigoIata }})</option></select>
        </label>
        <label>Fecha<input v-model="fecha" type="date" /></label>
        <button type="submit" class="mv-boton" :disabled="!puedeBuscar || buscando">{{ buscando ? 'Buscando…' : 'Buscar vuelos' }}</button>
      </form>

      <p v-if="error" role="alert" class="mv-alerta">{{ error }}</p>

      <div v-if="resultados" class="mv-tarjeta">
        <p v-if="!resultados.length" role="status">No hay vuelos programados para esa ruta y fecha.</p>
        <ul v-else class="mv-lista">
          <li v-for="v in resultados" :key="v.id">
            <div>
              <strong>{{ v.codigoVuelo }}</strong>
              <span>{{ v.origen.codigoIata }} → {{ v.destino.codigoIata }} · {{ hora(v.salidaProgramada) }} – {{ hora(v.llegadaProgramada) }}</span>
              <small>{{ v.estado }}</small>
            </div>
            <button type="button" class="mv-boton-borde" @click="elegido = v">Modificar</button>
          </li>
        </ul>
      </div>
    </template>
  </section>
</template>

<style scoped>
.mv-pagina { width: min(720px, calc(100% - 32px)); margin: 32px auto 64px; display: grid; gap: 20px; text-align: left; color: #142647; }
.mv-pagina h1 { margin: 0; font-size: 1.4rem; }
.mv-pagina header p { margin: 6px 0 0; font-size: .85rem; color: #51607d; }
.mv-tarjeta { background: #fff; border: 1px solid #dfe7f3; border-radius: 12px; padding: 24px; box-shadow: 0 1px 3px rgb(20 38 71 / .06); display: grid; gap: 16px; }
.mv-exito { border-color: #b8e0cb; }
.mv-exito h2 { margin: 0; font-size: 1.1rem; color: #137350; }
.mv-exito p, .mv-aviso { margin: 0; font-size: .85rem; color: #51607d; }
.mv-busqueda { grid-template-columns: 1fr 1fr 1fr auto; align-items: end; }
.mv-busqueda label { display: grid; gap: 6px; font-size: .8rem; font-weight: 650; color: #33415f; }
.mv-busqueda select, .mv-busqueda input { min-height: 42px; padding: 0 12px; border: 1px solid #c9d3e6; border-radius: 8px; background: #fff; font: inherit; font-weight: 500; }
.mv-lista { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }
.mv-lista li { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 12px 14px; border: 1px solid #e1e7f2; border-radius: 10px; }
.mv-lista li div { display: grid; gap: 2px; font-size: .85rem; }
.mv-lista small { color: #51607d; }
.mv-alerta { margin: 0; padding: 12px 14px; border: 1px solid #f1b4b4; border-radius: 8px; background: #fdecec; color: #991b1b; font-size: .85rem; }
.mv-acciones { display: flex; justify-content: flex-end; gap: 12px; }
.mv-boton { min-height: 42px; padding: 0 22px; border: 0; border-radius: 8px; background: #1452cc; color: #fff; font-weight: 720; }
.mv-boton:disabled { opacity: .6; }
.mv-boton-borde { min-height: 38px; padding: 0 18px; border: 1.5px solid #1452cc; border-radius: 8px; background: #fff; color: #1452cc; font-weight: 720; }
@media (max-width: 720px) { .mv-busqueda { grid-template-columns: 1fr; } }
</style>
