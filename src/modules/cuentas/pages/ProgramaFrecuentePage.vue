<script setup lang="ts">
import { computed, inject, nextTick, onMounted, ref, shallowRef, useId } from 'vue'
import ListaMovimientosPuntos from '../views/ListaMovimientosPuntos.vue'
import { crearServicioFidelizacion, mensajeFidelizacion, solicitudFidelizacionKey,
  type NivelFidelizacion, type PaginaMovimientos, type ResumenFidelizacion,
  type SolicitudFidelizacion } from '../services/fidelizacionResumenService'

const props = defineProps<{ solicitar?: SolicitudFidelizacion }>()
const solicitar = props.solicitar ?? inject(solicitudFidelizacionKey)
const api = solicitar ? crearServicioFidelizacion(solicitar) : null
const id = useId()
const resumen = shallowRef<ResumenFidelizacion | null>(null)
const cargando = ref(false)
const errorResumen = ref('')
const historialVisible = ref(false)
const historial = shallowRef<PaginaMovimientos | null>(null)
const tituloHistorial = ref<HTMLHeadingElement | null>(null)
const botonHistorial = ref<HTMLButtonElement | null>(null)
const cargandoHistorial = ref(false)
const errorHistorial = ref('')
const paginaFallida = ref(0)
const nivel: Record<NivelFidelizacion, string> = { BASICO: 'Básico', PLATA: 'Plata', ORO: 'Oro' }
const formatear = new Intl.NumberFormat('es-CL', { maximumFractionDigits: 20 })
const recientes = computed(() => resumen.value?.movimientosRecientes.slice(0, 5) ?? [])

async function cargarResumen() {
  if (!api || cargando.value) return
  cargando.value = true
  errorResumen.value = ''
  try { resumen.value = await api.resumen() }
  catch (error) { errorResumen.value = mensajeFidelizacion(error, 'No se pudo cargar tu resumen.') }
  finally { cargando.value = false }
}

async function cargarHistorial(pagina: number) {
  if (!api || cargandoHistorial.value || pagina < 0) return
  cargandoHistorial.value = true
  errorHistorial.value = ''
  paginaFallida.value = pagina
  try { historial.value = await api.movimientos(pagina) }
  catch (error) { errorHistorial.value = mensajeFidelizacion(error, 'No se pudo cargar esa página del historial.') }
  finally { cargandoHistorial.value = false }
}

async function abrirHistorial() {
  historialVisible.value = true
  void cargarHistorial(historial.value?.pagina ?? 0)
  await nextTick()
  tituloHistorial.value?.focus()
}

async function cerrarHistorial() {
  historialVisible.value = false
  await nextTick()
  botonHistorial.value?.focus()
}

onMounted(cargarResumen)
</script>

<template>
  <main class="viajero">
    <header>
      <strong>CUENTAS</strong>
      <h1>Programa de viajero frecuente</h1>
      <p>Consulta tu saldo, el avance de nivel y tus movimientos.</p>
    </header>
    <p v-if="!api" role="status">Inicia sesión como pasajero para ver tu programa.</p>
    <p v-else-if="cargando" role="status">Cargando resumen…</p>
    <section v-else-if="errorResumen" class="tarjeta">
      <p role="alert">{{ errorResumen }}</p>
      <button type="button" @click="cargarResumen">Reintentar resumen</button>
    </section>
    <template v-else-if="resumen">
      <section :aria-labelledby="id + '-saldo'" class="tarjeta">
        <h2 :id="id + '-saldo'">Tu saldo</h2>
        <dl class="metricas">
          <div><dt>Puntos disponibles</dt><dd>{{ formatear.format(resumen.puntosDisponibles) }}</dd></div>
          <div><dt>Millas acumuladas</dt><dd>{{ formatear.format(resumen.millasAcumuladas) }}</dd></div>
          <div><dt>Nivel actual</dt><dd>{{ nivel[resumen.nivelActual] }}</dd></div>
          <div><dt>Multiplicador</dt><dd>×{{ formatear.format(resumen.multiplicadorPuntos) }}</dd></div>
        </dl>
        <template v-if="resumen.progreso.nivelSiguiente">
          <label :for="id + '-progreso'">Progreso hacia {{ nivel[resumen.progreso.nivelSiguiente] }}: {{ resumen.progreso.porcentaje }}%</label>
          <progress :id="id + '-progreso'" :value="resumen.progreso.porcentaje" max="100" />
          <p>Te faltan {{ formatear.format(resumen.progreso.millasFaltantes) }} millas<span v-if="resumen.progreso.millasNivelSiguiente !== null"> de las {{ formatear.format(resumen.progreso.millasNivelSiguiente) }} requeridas</span>.</p>
        </template>
        <p v-else>Alcanzaste el nivel máximo.</p>
      </section>
      <section :aria-labelledby="id + '-beneficios'" class="tarjeta">
        <h2 :id="id + '-beneficios'">Beneficios disponibles</h2>
        <p v-if="!resumen.beneficiosDisponibles.length">No tienes beneficios disponibles en este momento.</p>
        <ul v-else class="beneficios">
          <li v-for="beneficio in resumen.beneficiosDisponibles" :key="beneficio.idBeneficio">
            <h3>{{ beneficio.nombre }}</h3>
            <p v-if="beneficio.descripcion">{{ beneficio.descripcion }}</p>
            <p>{{ formatear.format(beneficio.costoPuntos) }} puntos · Nivel {{ nivel[beneficio.nivelRequerido] }}</p>
          </li>
        </ul>
      </section>
      <section :aria-labelledby="id + '-recientes'" class="tarjeta">
        <h2 :id="id + '-recientes'">Movimientos recientes</h2>
        <ListaMovimientosPuntos :movimientos="recientes" mensaje-vacio="Todavía no tienes movimientos recientes." />
        <button v-if="!historialVisible" ref="botonHistorial" type="button" @click="abrirHistorial">Ver historial completo</button>
      </section>
      <section v-if="historialVisible" :aria-labelledby="id + '-historial'" class="tarjeta">
        <div class="cabecera">
          <h2 :id="id + '-historial'" ref="tituloHistorial" tabindex="-1">Historial de movimientos</h2>
          <button type="button" @click="cerrarHistorial">Cerrar historial</button>
        </div>
        <p v-if="cargandoHistorial" role="status">Cargando historial…</p>
        <div v-if="errorHistorial" class="cabecera">
          <p role="alert">{{ errorHistorial }}</p>
          <button type="button" @click="cargarHistorial(paginaFallida)">Reintentar historial</button>
        </div>
        <div v-if="historial" :aria-busy="cargandoHistorial">
          <ListaMovimientosPuntos :movimientos="historial.contenido" mensaje-vacio="No hay movimientos en esta página." />
          <nav v-if="historial.totalPaginas > 0" aria-label="Páginas del historial" class="paginacion">
            <button type="button" :disabled="cargandoHistorial || historial.pagina === 0"
              @click="cargarHistorial(historial.pagina - 1)">Anterior</button>
            <span role="status">Página {{ historial.pagina + 1 }} de {{ historial.totalPaginas }}</span>
            <button type="button" :disabled="cargandoHistorial || historial.pagina + 1 >= historial.totalPaginas"
              @click="cargarHistorial(historial.pagina + 1)">Siguiente</button>
          </nav>
        </div>
      </section>
    </template>
  </main>
</template>

<style scoped>
.viajero { --azul: #005be7; display: grid; gap: 18px; align-content: start; box-sizing: border-box; max-width: 900px; margin: auto; padding: clamp(20px, 5vw, 48px); color: #151515; text-align: left; font: 16px/1.45 Inter, 'Segoe UI', sans-serif; letter-spacing: normal; }
.tarjeta { display: grid; gap: 14px; border: 1px solid #d5dee9; border-radius: 16px; padding: clamp(16px, 4vw, 28px); background: #fff; }
h1, h2, h3, p, dl, dd { margin: 0; }
h1, h2, h3 { color: #00245b; }
header strong { color: var(--azul); font-size: .78rem; }
.metricas, .beneficios { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 150px), 1fr)); gap: 12px; }
.metricas div, .beneficios li { border-radius: 10px; padding: 12px; background: #eef5ff; overflow-wrap: anywhere; }
dt { color: #002e74; } dd { color: #00245b; font-size: 1.42rem; font-weight: 700; }
progress { width: 100%; height: 14px; accent-color: var(--azul); }
.beneficios { list-style: none; margin: 0; padding: 0; }
.beneficios h3 { font-size: 1rem; }
.cabecera, .paginacion { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; justify-content: space-between; }
.paginacion { justify-content: flex-start; padding-top: 10px; }
button { justify-self: start; min-height: 44px; padding: 8px 12px; border: 1px solid var(--azul); border-radius: 8px; background: white; color: #00378a; font: inherit; cursor: pointer; }
button:disabled { opacity: .65; cursor: default; }
:focus-visible { outline: 2px solid #00378a; outline-offset: 3px; }
[role='alert'] { color: #a11b29; }
</style>
