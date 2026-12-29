<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BuscadorVuelosAdmin from '../../../components/busqueda/BuscadorVuelosAdmin.vue'
import CabeceraAdminVuelos from '../../../components/busqueda/CabeceraAdminVuelos.vue'
import ConfiguracionCabinasVuelo from '../../../components/busqueda/ConfiguracionCabinasVuelo.vue'
import {
  configurarCabinasVuelo,
  obtenerDisponibilidadVuelo,
} from '../../../services/busqueda/programacionService'
import type {
  CabinaBorrador,
  ConfiguracionCabinasResponse,
  VueloEncontrado,
} from '../../../types/busqueda/programacion'
import {
  aPayloadCabinas,
  cabinasDesdeDisponibilidad,
  cabinasIniciales,
  validarCabinas,
} from '../../../utils/busqueda/cabinas'
import { etiquetaCabina } from '../../../utils/busqueda/tarifas'

const route = useRoute()
const router = useRouter()
const volver = () => router.push('/administracion')

const vueloIdDirecto = ref<number | ''>('')
const vueloSeleccionado = ref<{ id: number, etiqueta: string }>()
const cabinas = ref<CabinaBorrador[]>(cabinasIniciales())
const cargando = ref(false)
const guardando = ref(false)
const intento = ref(false)
const error = ref('')
const guardado = ref<ConfiguracionCabinasResponse>()
let consulta: AbortController | undefined

const hora = (valor: string) => valor.replace('T', ' ').slice(0, 16)

async function abrirVuelo(id: number, etiqueta: string) {
  consulta?.abort()
  const actual = new AbortController()
  consulta = actual
  vueloSeleccionado.value = { id, etiqueta }
  guardado.value = undefined
  error.value = ''
  intento.value = false
  cargando.value = true
  cabinas.value = cabinasIniciales()
  try {
    const disponibilidad = await obtenerDisponibilidadVuelo(id, actual.signal)
    if (actual.signal.aborted) return
    if (disponibilidad.length) {
      cabinas.value = cabinasDesdeDisponibilidad(disponibilidad)
      const codigo = disponibilidad[0]?.codigoVuelo
      if (codigo && etiqueta.startsWith('Vuelo #')) {
        vueloSeleccionado.value = { id, etiqueta: `${codigo} (ID ${id})` }
      }
    }
  } catch (e) {
    if (!actual.signal.aborted) {
      error.value = e instanceof Error ? e.message : 'No se pudo consultar la configuración actual del vuelo.'
    }
  } finally {
    if (!actual.signal.aborted) cargando.value = false
  }
}

function seleccionarDeBusqueda(vuelo: VueloEncontrado) {
  const etiqueta = `${vuelo.codigoVuelo} · ${vuelo.origen.codigoIata} → ${vuelo.destino.codigoIata} (${hora(vuelo.salidaProgramada)})`
  void abrirVuelo(vuelo.id, etiqueta)
}

function seleccionarPorId() {
  const id = Number(vueloIdDirecto.value)
  if (!Number.isInteger(id) || id <= 0) {
    error.value = 'Ingresa un ID de vuelo válido.'
    return
  }
  void abrirVuelo(id, `Vuelo #${id}`)
}

async function guardar() {
  if (!vueloSeleccionado.value) return
  intento.value = true
  error.value = ''
  const errorValidacion = validarCabinas(cabinas.value)
  if (errorValidacion) return

  guardando.value = true
  try {
    guardado.value = await configurarCabinasVuelo(vueloSeleccionado.value.id, aPayloadCabinas(cabinas.value))
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'No se pudo guardar la configuración de cabinas.'
  } finally {
    guardando.value = false
  }
}

onMounted(() => {
  const idQuery = Number(route.query.vueloId)
  if (Number.isInteger(idQuery) && idQuery > 0) {
    vueloIdDirecto.value = idQuery
    void abrirVuelo(idQuery, `Vuelo #${idQuery}`)
  }
})
onUnmounted(() => consulta?.abort())
</script>

<template>
  <section class="cc-pagina">
    <CabeceraAdminVuelos
      titulo="Configurar cabinas por vuelo"
      subtitulo="Define para cada vuelo las clases de cabina disponibles (Economy, Premium Economy, Business) y su capacidad asignada."
    />

    <div v-if="guardado && vueloSeleccionado" class="cc-tarjeta cc-exito" role="status">
      <h2>{{ guardado.mensaje || 'Configuración de cabinas actualizada' }}</h2>
      <p><strong>{{ vueloSeleccionado.etiqueta }}</strong></p>
      <ul class="cc-resumen">
        <li v-for="item in guardado.cabinas" :key="item.claseCabina">
          <span>{{ etiquetaCabina(item.claseCabina) }}</span>
          <strong>{{ item.capacidad > 0 ? `${item.capacidad} asientos` : 'No disponible' }}</strong>
        </li>
      </ul>
      <div class="cc-acciones">
        <button type="button" class="cc-boton-borde" @click="volver()">Volver</button>
        <button type="button" class="cc-boton" @click="guardado = undefined; vueloSeleccionado = undefined">
          Configurar otro vuelo
        </button>
      </div>
    </div>

    <div v-else-if="vueloSeleccionado" class="cc-tarjeta">
      <div class="cc-vuelo">
        <div>
          <small>Vuelo seleccionado</small>
          <strong>{{ vueloSeleccionado.etiqueta }}</strong>
        </div>
        <button type="button" class="cc-boton-borde" :disabled="guardando" @click="vueloSeleccionado = undefined; error = ''">
          Cambiar vuelo
        </button>
      </div>

      <p v-if="cargando" role="status" class="cc-estado">Cargando configuración actual de cabinas…</p>
      <p v-if="error" role="alert" class="cc-alerta">{{ error }}</p>

      <form v-if="!cargando" class="cc-formulario" novalidate @submit.prevent="guardar">
        <ConfiguracionCabinasVuelo
          v-model="cabinas"
          :error="intento ? validarCabinas(cabinas) : ''"
          :deshabilitado="guardando"
        />
        <div class="cc-acciones">
          <button type="button" class="cc-boton-borde" :disabled="guardando" @click="vueloSeleccionado = undefined">
            Cancelar
          </button>
          <button type="submit" class="cc-boton" :disabled="guardando">
            {{ guardando ? 'Guardando…' : 'Guardar configuración' }}
          </button>
        </div>
      </form>
    </div>

    <template v-else>
      <form class="cc-tarjeta cc-directo" @submit.prevent="seleccionarPorId">
        <label>
          <span>Abrir vuelo por ID</span>
          <input v-model.number="vueloIdDirecto" type="number" min="1" inputmode="numeric" placeholder="Ej. 1" />
        </label>
        <button type="submit" class="cc-boton-borde">Configurar por ID</button>
      </form>

      <BuscadorVuelosAdmin texto-accion="Configurar cabinas" @seleccionar="seleccionarDeBusqueda" />
    </template>
  </section>
</template>

<style scoped>
.cc-pagina { width: min(720px, calc(100% - 32px)); margin: 32px auto 64px; display: grid; gap: 20px; text-align: left; color: var(--color-text-primary); }
.cc-tarjeta { background: var(--color-bg-surface); border: 1px solid var(--color-border); border-radius: 12px; padding: 24px; box-shadow: var(--shadow-sm); display: grid; gap: 16px; }
.cc-directo { grid-template-columns: 1fr auto; align-items: end; }
.cc-directo label { display: grid; gap: 6px; font-size: var(--font-size-xs); font-weight: var(--font-weight-semibold); color: var(--color-text-secondary); }
.cc-directo input { min-height: 42px; padding: 0 12px; border: 1px solid var(--color-border-strong); border-radius: 8px; background: var(--color-bg-surface); font: inherit; font-weight: var(--font-weight-medium); color: var(--color-text-primary); }
.cc-vuelo { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding-bottom: 12px; border-bottom: 1px solid var(--color-border); }
.cc-vuelo div { display: grid; gap: 2px; }
.cc-vuelo small { font-size: var(--font-size-xs); color: var(--color-text-secondary); }
.cc-formulario { display: grid; gap: 18px; }
.cc-estado { margin: 0; font-size: var(--font-size-sm); color: var(--color-text-secondary); }
.cc-alerta { margin: 0; padding: 12px 14px; border: 1px solid var(--color-danger-border); border-radius: 8px; background: var(--color-danger-bg); color: var(--color-danger); font-size: var(--font-size-sm); }
.cc-exito { border-color: var(--color-success-border); }
.cc-exito h2 { margin: 0; font-size: var(--font-size-md); color: var(--color-success); }
.cc-exito p { margin: 0; font-size: var(--font-size-sm); color: var(--color-text-secondary); }
.cc-resumen { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.cc-resumen li { display: flex; justify-content: space-between; padding: 10px 12px; border: 1px solid var(--color-border); border-radius: 8px; font-size: var(--font-size-sm); }
.cc-acciones { display: flex; justify-content: flex-end; gap: 12px; }
.cc-boton { min-height: 42px; padding: 0 22px; border: 0; border-radius: 8px; background: var(--color-primary); color: var(--color-text-inverse); font-weight: var(--font-weight-bold); }
.cc-boton:disabled { opacity: .6; }
.cc-boton-borde { min-height: 42px; padding: 0 18px; border: 1.5px solid var(--color-primary); border-radius: 8px; background: var(--color-bg-surface); color: var(--color-primary); font-weight: var(--font-weight-bold); }
@media (max-width: 640px) { .cc-directo { grid-template-columns: 1fr; } }
</style>
