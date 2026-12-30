<script setup lang="ts" generic="Fila">
import { computed, ref, watch } from 'vue'
import { sesionAdministracion } from '../../services/administracion/api'

const props = defineProps<{
  label: string
  headers: string[]
  tableClass: string
  filas: readonly Fila[]
  loading: boolean
  error: string
  emptyMessage: string
  sinPaginacion?: boolean
  barraFiltros?: HTMLElement | null
  paginacionRemota?: { pagina: number; tamano: number; totalPaginas: number }
}>()
const emit = defineEmits<{
  'request-login': []
  retry: []
  paginar: [pagina: number, tamano: number]
}>()

const tamanos = [5, 10, 50]
const paginaLocal = ref(0)
const tamanoLocal = ref(5)
const pagina = computed(() => props.paginacionRemota?.pagina ?? paginaLocal.value)
const tamano = computed(() => props.paginacionRemota?.tamano ?? tamanoLocal.value)
const totalPaginas = computed(() => props.paginacionRemota?.totalPaginas ?? Math.ceil(props.filas.length / tamano.value))
const mostrarPaginacion = computed(() => sesionAdministracion.value && !props.sinPaginacion && !props.error && totalPaginas.value > 0)
const filasVisibles = computed(() => {
  if (props.sinPaginacion || props.paginacionRemota) return props.filas
  const inicio = pagina.value * tamano.value
  return props.filas.slice(inicio, inicio + tamano.value)
})
const paginasVisibles = computed(() => {
  const cantidad = Math.min(5, totalPaginas.value)
  const inicio = Math.max(0, Math.min(pagina.value - 2, totalPaginas.value - cantidad))
  return Array.from({ length: cantidad }, (_, indice) => inicio + indice)
})

watch(() => props.filas, () => { paginaLocal.value = 0 })

const contenido = ref<HTMLElement | null>(null)
const altoReservado = ref(0)
watch([tamano, totalPaginas], () => { altoReservado.value = 0 })

function cambiarPagina(nueva: number, nuevoTamano = tamano.value) {
  if (props.loading) return
  if (nuevoTamano === tamano.value && nuevoTamano <= 10) altoReservado.value = contenido.value?.offsetHeight ?? 0
  if (props.paginacionRemota) {
    emit('paginar', nueva, nuevoTamano)
  } else {
    paginaLocal.value = nueva
    tamanoLocal.value = nuevoTamano
  }
}

function cambiarTamano(evento: Event) {
  const nuevoTamano = Number((evento.target as HTMLSelectElement).value)
  if (tamanos.includes(nuevoTamano)) cambiarPagina(0, nuevoTamano)
}
</script>

<template>
  <section class="admin-card" :aria-label="label" :aria-busy="loading">
    <Teleport v-if="mostrarPaginacion && barraFiltros" :to="barraFiltros">
      <label class="admin-pagination-size admin-pagination-top">
        Por página
        <select class="admin-button compact" aria-label="Registros por página, arriba"
          :value="tamano" :disabled="loading" @change="cambiarTamano">
          <option v-for="opcion in tamanos" :key="opcion" :value="opcion">{{ opcion }}</option>
        </select>
      </label>
    </Teleport>
    <div ref="contenido" :style="{ minHeight: altoReservado + 'px' }">
      <div class="admin-table-scroll">
        <table class="admin-table" :class="tableClass">
          <slot name="columns" />
          <thead><tr><th v-for="header in headers" :key="header" scope="col">{{ header }}</th></tr></thead>
          <tbody v-if="sesionAdministracion && filasVisibles.length"><slot :filas-visibles="filasVisibles" /></tbody>
        </table>
      </div>
      <div v-if="!sesionAdministracion || !filasVisibles.length" class="admin-empty admin-list-status">
        <div v-if="!sesionAdministracion">
          Inicia sesión para consultar el listado.
          <button type="button" class="admin-text-button" @click="emit('request-login')">Iniciar sesión</button>
        </div>
        <span v-else-if="loading" role="status">Cargando…</span>
        <div v-else-if="error">
          <span role="alert">{{ error }}</span>
          <button type="button" class="admin-text-button" @click="emit('retry')">Reintentar</button>
        </div>
        <span v-else role="status">{{ emptyMessage }}</span>
      </div>
    </div>
    <nav v-if="mostrarPaginacion" class="admin-pagination" :aria-label="'Paginación de ' + label">
      <label class="admin-pagination-size">
        Por página
        <select class="admin-button compact" aria-label="Registros por página, abajo"
          :value="tamano" :disabled="loading" @change="cambiarTamano">
          <option v-for="opcion in tamanos" :key="opcion" :value="opcion">{{ opcion }}</option>
        </select>
      </label>
      <div v-if="totalPaginas > 1" class="admin-pagination-buttons">
        <button type="button" class="admin-button compact admin-pagination-arrow" aria-label="Página anterior"
          :disabled="pagina === 0 || loading" @click="cambiarPagina(pagina - 1)">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
            stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
            <path d="M20 12H4m7-7-7 7 7 7" />
          </svg>
        </button>
        <button v-for="numero in paginasVisibles" :key="numero" type="button"
          class="admin-button compact" :class="{ primary: numero === pagina }"
          :aria-label="'Página ' + (numero + 1)" :aria-current="numero === pagina ? 'page' : undefined"
          :disabled="loading" @click="numero !== pagina && cambiarPagina(numero)">{{ numero + 1 }}</button>
        <button type="button" class="admin-button compact admin-pagination-arrow" aria-label="Página siguiente"
          :disabled="pagina + 1 >= totalPaginas || loading" @click="cambiarPagina(pagina + 1)">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
            stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
            <path d="M4 12h16m-7-7 7 7-7 7" />
          </svg>
        </button>
      </div>
      <span role="status" class="admin-sr-only">Página {{ pagina + 1 }} de {{ totalPaginas }}</span>
    </nav>
  </section>
</template>
