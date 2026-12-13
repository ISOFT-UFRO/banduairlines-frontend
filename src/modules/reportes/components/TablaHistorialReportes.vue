<script setup lang="ts">
import type { ReporteResumen } from '../types/reportes'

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

<style scoped>
.tabla-reportes {
  width: 100%;
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  padding: 1.25rem 1.5rem 0.5rem;
  overflow: hidden;
  box-sizing: border-box;
}

.tabla-reportes__cabecera {
  margin-bottom: 1rem;
}

.tabla-reportes__titulo {
  margin: 0;
  font-size: 1.15rem;
  font-weight: 700;
  line-height: 1.3;
  letter-spacing: -0.01em;
  color: #1c1c1c;
}

.tabla-reportes__estado {
  padding: 2.5rem 1.5rem;
  text-align: center;
  color: #6b7280;
  font-size: 0.925rem;
}

.tabla-reportes__contenedor {
  width: 100%;
  overflow-x: auto;
}

.tabla-reportes__tabla {
  width: 100%;
  border-collapse: collapse;
  background: #ffffff;
}

.tabla-reportes__encabezado {
  background: #f9fafb;
  border-bottom: 1px solid #e5e7eb;
}

.tabla-reportes__th {
  padding: 0.9rem 1.5rem;
  font-size: 0.85rem;
  font-weight: 600;
  color: #1c1c1c;
  text-align: left;
}

.tabla-reportes__th--codigo {
  width: 30%;
}

.tabla-reportes__th--fecha {
  width: 40%;
}

.tabla-reportes__th--acciones {
  width: 30%;
  text-align: right;
}

.tabla-reportes__fila {
  border-bottom: 1px solid #eef0f4;
  transition: background-color 120ms ease;
}

.tabla-reportes__fila:last-child {
  border-bottom: 0;
}

.tabla-reportes__fila:hover {
  background: #f8fafd;
}

.tabla-reportes__celda {
  padding: 0.85rem 1.5rem;
  font-size: 0.875rem;
  color: #1c1c1c;
  vertical-align: middle;
}

.tabla-reportes__celda--codigo {
  font-weight: 500;
}

.tabla-reportes__celda--fecha {
  color: #374151;
}

.tabla-reportes__celda--acciones {
  text-align: right;
}

.tabla-reportes__acciones {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  gap: 0.75rem;
}

.boton-reporte {
  min-width: 82px;
  height: 34px;
  padding: 0 1rem;
  border-radius: 6px;
  font-family: inherit;
  font-size: 0.825rem;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 150ms ease, border-color 150ms ease, color 150ms ease;
}

.boton-reporte:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.boton-reporte:focus-visible {
  outline: 2px solid #005ce6;
  outline-offset: 2px;
}

.boton-reporte--primario {
  background: #005ce6;
  border: 1px solid #005ce6;
  color: #ffffff;
}

.boton-reporte--primario:hover:not(:disabled) {
  background: #00378a;
  border-color: #00378a;
}

.boton-reporte--secundario {
  background: #ffffff;
  border: 1px solid #005ce6;
  color: #005ce6;
}

.boton-reporte--secundario:hover:not(:disabled) {
  background: #eff6ff;
  border-color: #00378a;
  color: #00378a;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

@media (max-width: 640px) {
  .tabla-reportes {
    padding: 1rem 0.85rem 0.5rem;
  }

  .tabla-reportes__th,
  .tabla-reportes__celda {
    padding: 0.75rem 0.9rem;
  }

  .tabla-reportes__acciones {
    gap: 0.5rem;
  }

  .boton-reporte {
    min-width: 68px;
    padding: 0 0.75rem;
  }
}
</style>
