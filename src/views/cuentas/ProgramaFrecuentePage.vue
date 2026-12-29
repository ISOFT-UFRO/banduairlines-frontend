<script setup lang="ts">
import { useRouter } from 'vue-router'
import { computed, inject, nextTick, onMounted, ref, shallowRef, useId } from 'vue'
import CabeceraPerfil from '../../components/cuentas/CabeceraPerfil.vue'
import ListaMovimientosPuntos from './ListaMovimientosPuntos.vue'
import { crearServicioFidelizacion, mensajeFidelizacion, solicitudFidelizacionKey,
  type NivelFidelizacion, type PaginaMovimientos, type ResumenFidelizacion,
  type SolicitudFidelizacion } from '../../services/cuentas/fidelizacionResumenService'
import { limpiarSesionLocal } from '../../services/cuentas/inicioSesionService'

const router = useRouter()

const props = defineProps<{ solicitar?: SolicitudFidelizacion }>()
const solicitar = props.solicitar ?? inject(solicitudFidelizacionKey)
const api = solicitar ? crearServicioFidelizacion(solicitar) : null
const id = useId()
const categorias: NivelFidelizacion[] = ['BASICO', 'PLATA', 'ORO']
const resumen = shallowRef<ResumenFidelizacion | null>(null)
const cargando = ref(false)
const errorResumen = ref('')
const sesionVencida = ref(false)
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

function manejarSesionVencida(error: unknown): boolean {
  const dato = error as { status?: number; code?: string; message?: string } | null | undefined
  const vencida = dato?.status === 401 || dato?.code === 'NO_AUTENTICADO' ||
    dato?.message === 'Se requiere una sesión vigente.'
  if (vencida) {
    limpiarSesionLocal()
    sesionVencida.value = true
  }
  return vencida
}

function volverAlInicioSesion() {
  void router.push('/cuentas/inicio-sesion')
}

async function cargarResumen() {
  if (!api || cargando.value) return
  cargando.value = true
  errorResumen.value = ''
  try { resumen.value = await api.resumen() }
  catch (error) {
    if (!manejarSesionVencida(error)) errorResumen.value = mensajeFidelizacion(error, 'No se pudo cargar tu resumen.')
  }
  finally { cargando.value = false }
}

async function cargarHistorial(pagina: number) {
  if (!api || cargandoHistorial.value || pagina < 0) return
  cargandoHistorial.value = true
  errorHistorial.value = ''
  paginaFallida.value = pagina
  try { historial.value = await api.movimientos(pagina) }
  catch (error) {
    if (!manejarSesionVencida(error)) errorHistorial.value = mensajeFidelizacion(error, 'No se pudo cargar esa página del historial.')
  }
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

onMounted(() => cargarResumen())
</script>

<template>
  <div class="rf7">
  <main class="viajero">
    <CabeceraPerfil :nivel-actual="resumen?.nivelActual" />
    <p v-if="!api" role="status">Inicia sesión como pasajero para ver tu programa.</p>
    <p v-else-if="cargando" role="status">Cargando resumen…</p>
    <section v-else-if="sesionVencida" class="tarjeta">
      <p role="alert">Tu sesión venció. Inicia sesión de nuevo para continuar.</p>
      <button type="button" @click="volverAlInicioSesion">Volver al inicio de sesión</button>
    </section>
    <section v-else-if="errorResumen" class="tarjeta">
      <p role="alert">{{ errorResumen }}</p>
      <button type="button" @click="cargarResumen">Reintentar resumen</button>
    </section>
    <template v-else-if="resumen">
      <section :aria-labelledby="id + '-saldo'" class="resumen">
        <h2 :id="id + '-saldo'" class="sr">Nivel y beneficios</h2>
        <dl class="metricas">
          <div><dt>Saldo de puntos</dt><dd>{{ formatear.format(resumen.puntosDisponibles) }}</dd></div>
          <div><dt>Millas acumuladas</dt><dd>{{ formatear.format(resumen.millasAcumuladas) }}</dd></div>
          <div v-if="resumen.progreso.nivelSiguiente">
            <dt>Próximo nivel: {{ nivel[resumen.progreso.nivelSiguiente] }}</dt>
            <dd>{{ formatear.format(resumen.progreso.millasFaltantes) }} millas restantes</dd>
          </div>
          <div v-else><dt>Tu nivel</dt><dd>Nivel máximo</dd></div>
        </dl>
        <p>Las millas determinan tu nivel. Tus puntos se utilizan para canjear recompensas.</p>
        <template v-if="resumen.progreso.nivelSiguiente">
          <label :for="id + '-progreso'">
            {{ formatear.format(resumen.millasAcumuladas) }}<template v-if="resumen.progreso.millasNivelSiguiente !== null"> de {{ formatear.format(resumen.progreso.millasNivelSiguiente) }}</template> millas para {{ nivel[resumen.progreso.nivelSiguiente] }} · {{ resumen.progreso.porcentaje }}%
          </label>
          <progress :id="id + '-progreso'" :value="resumen.progreso.porcentaje" max="100" />
        </template>
        <div class="metricas niveles" aria-label="Niveles del programa">
          <article v-for="categoria in categorias" :key="categoria" :class="{ actual: categoria === resumen.nivelActual }">
            <p v-if="categoria === resumen.nivelActual" class="nivel">Tu nivel actual</p>
            <p v-else-if="categoria === resumen.progreso.nivelSiguiente">Te faltan {{ formatear.format(resumen.progreso.millasFaltantes) }} millas</p>
            <p v-else>Nivel del programa</p>
            <h3>{{ nivel[categoria] }}</h3>
            <p v-if="categoria === resumen.nivelActual" class="multiplicador">×{{ formatear.format(resumen.multiplicadorPuntos) }} puntos</p>
            <p v-if="categoria === resumen.progreso.nivelSiguiente && resumen.progreso.millasNivelSiguiente !== null">Desde {{ formatear.format(resumen.progreso.millasNivelSiguiente) }} millas</p>
          </article>
        </div>
      </section>
      <section :aria-labelledby="id + '-beneficios'" class="tarjeta">
        <h2 :id="id + '-beneficios'">Beneficios de tu nivel</h2>
        <p v-if="!resumen.beneficiosDisponibles.length">No tienes beneficios disponibles en este momento.</p>
        <ul v-else class="beneficios">
          <li v-for="beneficio in resumen.beneficiosDisponibles" :key="beneficio.idBeneficio">
            <h3>{{ beneficio.nombre }}</h3>
            <p v-if="beneficio.descripcion">{{ beneficio.descripcion }}</p>
            <p>{{ formatear.format(beneficio.costoPuntos) }} puntos · Nivel {{ nivel[beneficio.nivelRequerido] }}</p>
          </li>
        </ul>
        <button type="button" @click="router.push('/cuentas/beneficios')">Ver catálogo completo</button>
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
  </div>
</template>

<style scoped>
.rf7 { --azul: var(--color-primary); --oscuro: var(--color-text-primary); min-height: 100vh; color: var(--oscuro); background: var(--color-bg-muted); text-align: left; font-family: var(--font-family-base); font-size: var(--font-size-base); line-height: var(--line-height-normal); letter-spacing: var(--letter-spacing-normal); }
.viajero { display: grid; gap: 16px; align-content: start; box-sizing: border-box; width: min(100%, 1450px); margin: auto; padding: 38px clamp(16px, 5vw, 86px) 60px; }
.cabecera, .paginacion { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
.cabecera { justify-content: space-between; }
.cabecera-perfil { margin-bottom: 8px; }
.tarjeta { display: grid; gap: 14px; border-radius: 14px; padding: clamp(16px, 2vw, 30px); background: var(--color-bg-surface); }
.resumen { display: grid; gap: 12px; }
h2, h3, p, dl, dd { margin: 0; }
h2 { font-size: var(--font-size-lg); } h3 { font-size: var(--font-size-lg); }
.metricas, .beneficios { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px), 1fr)); gap: 14px; }
.metricas > div, .niveles > article { border-radius: 12px; padding: 14px 18px; background: var(--color-bg-surface); overflow-wrap: anywhere; border: 2px solid transparent; }
.niveles > article { display: grid; gap: 6px; align-content: start; min-height: 100px; }
.niveles > article.actual { border-color: var(--azul); }
.niveles p, .nivel, .resumen > label, .resumen > p { font-size: var(--font-size-sm); }
.nivel { color: var(--color-primary); font-weight: var(--font-weight-semibold); }
.niveles .multiplicador { font-size: var(--font-size-base); font-weight: var(--font-weight-bold); }
dt { color: var(--color-text-secondary); font-size: var(--font-size-sm); } dd { font-size: clamp(18px, 2vw, 28px); font-weight: var(--font-weight-bold); }
progress { width: 100%; height: 13px; accent-color: var(--azul); }
.beneficios { list-style: none; margin: 0; padding: 0; }
.beneficios li { border-radius: 8px; padding: 12px; background: var(--color-primary-soft); }
.beneficios h3 { font-size: var(--font-size-base); }
.paginacion { padding-top: 10px; }
button { justify-self: start; min-height: 40px; padding: 7px 14px; border: 1px solid var(--color-border-strong); border-radius: 8px; background: var(--color-bg-surface); color: var(--color-secondary); font: inherit; font-size: var(--font-size-sm); cursor: pointer; }
button.primario { color: var(--color-text-inverse); background: var(--azul); border-color: var(--azul); }
button:disabled { opacity: .65; cursor: default; }
:focus-visible { outline: 2px solid var(--color-border-focus); outline-offset: 3px; }
[role='alert'] { color: var(--color-danger); }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
</style>
