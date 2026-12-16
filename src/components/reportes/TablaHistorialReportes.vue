<script setup lang="ts">
import type { ReporteResumen } from '../../types/reportes/reportes'
import '../../styles/reportes.css'

withDefaults(
  defineProps<{
    reportes: ReporteResumen[]
    cargando?: boolean
    codigoEnviando?: number | null
    codigoCargandoVer?: number | null
  }>(),
  {
    cargando: false,
    codigoEnviando: null,
    codigoCargandoVer: null,
  },
)

const emit = defineEmits<{
  ver: [reporte: ReporteResumen]
  enviar: [reporte: ReporteResumen]
}>()
</script>

<template>
  <section class="tabla-reportes" aria-label="Historial de reportes">
    <div class="tabla-reportes__cabecera">
      <h1 class="tabla-reportes__titulo">Reportes</h1>
    </div>

    <div v-if="cargando" class="tabla-reportes__estado" role="status" aria-live="polite">
      Cargando historial de reportes...
    </div>

    <div v-else-if="reportes.length === 0" class="tabla-reportes__estado">
      No hay reportes disponibles para mostrar.
    </div>

    <div v-else class="tabla-reportes__contenedor">
      <table class="tabla-reportes__tabla">
        <thead>
          <tr class="tabla-reportes__encabezado">
            <th scope="col" class="tabla-reportes__th tabla-reportes__th--codigo">Código</th>
            <th scope="col" class="tabla-reportes__th tabla-reportes__th--fecha">Fecha</th>
            <th scope="col" class="tabla-reportes__th tabla-reportes__th--acciones">
              <span class="sr-only">Acciones</span>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="reporte in reportes"
            :key="reporte.codigo"
            class="tabla-reportes__fila"
          >
            <td class="tabla-reportes__celda tabla-reportes__celda--codigo">
              {{ reporte.codigo }}
            </td>
            <td class="tabla-reportes__celda tabla-reportes__celda--fecha">
              {{ reporte.fecha }}
            </td>
            <td class="tabla-reportes__celda tabla-reportes__celda--acciones">
              <div class="tabla-reportes__acciones">
                <button
                  type="button"
                  class="boton-reporte boton-reporte--primario"
                  :disabled="codigoCargandoVer === reporte.codigo"
                  :aria-label="`Ver reporte ${reporte.codigo}`"
                  @click="emit('ver', reporte)"
                >
                  {{ codigoCargandoVer === reporte.codigo ? 'Abriendo...' : 'Ver' }}
                </button>
                <button
                  type="button"
                  class="boton-reporte boton-reporte--secundario"
                  :disabled="codigoEnviando === reporte.codigo"
                  :aria-label="`Enviar reporte ${reporte.codigo}`"
                  @click="emit('enviar', reporte)"
                >
                  {{ codigoEnviando === reporte.codigo ? 'Enviando...' : 'Enviar' }}
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
