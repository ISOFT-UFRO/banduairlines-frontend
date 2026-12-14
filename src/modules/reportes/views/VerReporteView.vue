<script setup lang="ts">
import { onMounted, ref } from 'vue'
import FooterReportes from '../components/FooterReportes.vue'
import HeaderReportes from '../components/HeaderReportes.vue'
import { obtenerDetalleReporte } from '../services/verReporteService'
import type { ReporteDetalle } from '../types/verReporte'

const props = withDefaults(
  defineProps<{
    codigo?: number
  }>(),
  {
    codigo: 45,
  },
)

const emit = defineEmits<{
  volver: []
}>()

const reporte = ref<ReporteDetalle | null>(null)
const cargando = ref(false)
const errorCarga = ref<string | null>(null)
const aviso = ref<string | null>(null)

function formatearMoneda(monto: number): string {
  return `$${new Intl.NumberFormat('es-CL').format(monto)}`
}

async function cargarDetalle() {
  cargando.value = true
  errorCarga.value = null

  try {
    reporte.value = await obtenerDetalleReporte(props.codigo)
  } catch {
    errorCarga.value = 'No se pudo cargar el detalle del reporte. Intenta nuevamente.'
  } finally {
    cargando.value = false
  }
}

function manejarVolver() {
  emit('volver')
  if (window.history.length > 1) {
    window.history.back()
  } else {
    aviso.value = 'Acción "Volver al historial" ejecutada (en espera de integración con el enrutador global).'
  }
}

function manejarNavegacion(seccion: string) {
  if (seccion === 'Reportes') return
  aviso.value = `Navegación a "${seccion}" pendiente de integración con el enrutador global.`
}

function manejarPerfil() {
  aviso.value = 'Menú de perfil Administrador pendiente de integración con el módulo de cuentas.'
}

onMounted(() => {
  void cargarDetalle()
})
</script>

<template>
  <div class="pagina-ver-reporte">
    <HeaderReportes
      activo="Reportes"
      @navegar="manejarNavegacion"
      @perfil="manejarPerfil"
    />

    <main class="ver-reporte">
      <div class="ver-reporte__contenido">
        <div class="ver-reporte__barra-superior">
          <button
            type="button"
            class="boton-volver"
            @click="manejarVolver"
          >
            <span aria-hidden="true">&lt;</span>
            <span>Volver al historial</span>
          </button>
        </div>

        <div v-if="aviso" class="alerta-info" role="status" aria-live="polite">
          <span>{{ aviso }}</span>
          <button
            type="button"
            class="alerta-info__cerrar"
            aria-label="Cerrar notificación"
            @click="aviso = null"
          >
            ×
          </button>
        </div>

        <section class="reporte-tarjeta" aria-label="Detalle del reporte comercial">
          <div v-if="cargando" class="reporte-estado" role="status" aria-live="polite">
            Cargando detalle del reporte...
          </div>

          <div v-else-if="errorCarga" class="reporte-estado reporte-estado--error" role="alert">
            <p>{{ errorCarga }}</p>
            <button type="button" class="boton-reintentar" @click="cargarDetalle">
              Reintentar
            </button>
          </div>

          <template v-else-if="reporte">
            <header class="reporte-encabezado">
              <h1 class="reporte-encabezado__titulo">
                REPORTE DE ESTADÍSTICAS COMERCIALES
              </h1>

              <div class="reporte-parametros">
                <p class="reporte-parametros__linea">Parámetros de exportación:</p>
                <p class="reporte-parametros__linea">
                  Período: {{ reporte.parametros.periodo }} |
                  Rutas: {{ reporte.parametros.rutas }} |
                  Estado Reserva: {{ reporte.parametros.estadoReserva }} |
                  Estado Pago: {{ reporte.parametros.estadoPago }}
                </p>
              </div>
            </header>

            <section class="reporte-seccion" aria-labelledby="titulo-resumen-ejecutivo">
              <h2 id="titulo-resumen-ejecutivo" class="reporte-seccion__titulo">
                Resumen Ejecutivo
              </h2>

              <div class="resumen-grid">
                <article class="metrica-card">
                  <span class="metrica-card__etiqueta">Ingresos</span>
                  <strong class="metrica-card__valor">
                    {{ formatearMoneda(reporte.resumenEjecutivo.ingresos) }}
                  </strong>
                </article>

                <article class="metrica-card">
                  <span class="metrica-card__etiqueta">Ventas Concretadas</span>
                  <strong class="metrica-card__valor">
                    {{ reporte.resumenEjecutivo.ventasConcretadas }} Operaciones Aereas
                  </strong>
                </article>

                <article class="metrica-card">
                  <span class="metrica-card__etiqueta">Ocupación Promedio</span>
                  <strong class="metrica-card__valor">
                    {{ reporte.resumenEjecutivo.ocupacionPromedio }}%
                  </strong>
                </article>
              </div>
            </section>

            <section class="reporte-seccion" aria-labelledby="titulo-desglose">
              <h2 id="titulo-desglose" class="reporte-seccion__titulo">
                Desglose Demográfico y Comercial
              </h2>

              <div class="desglose-fila">
                <article class="desglose-card">
                  <span class="desglose-card__subtitulo">Cantidad de Pasajeros</span>
                  <dl class="desglose-lista">
                    <div class="desglose-lista__fila">
                      <dt>Adultos (12+ años)</dt>
                      <dd>{{ reporte.desgloseDemografico.adultos }}</dd>
                    </div>
                    <div class="desglose-lista__fila">
                      <dt>Niños (2 - 11 años)</dt>
                      <dd>{{ reporte.desgloseDemografico.ninos }}</dd>
                    </div>
                    <div class="desglose-lista__fila">
                      <dt>Bebés (Menores 2 años)</dt>
                      <dd>{{ reporte.desgloseDemografico.bebes }}</dd>
                    </div>
                  </dl>
                </article>

                <article class="desglose-card">
                  <span class="desglose-card__subtitulo">Adopción de Oferta Comercial</span>
                  <dl class="desglose-lista">
                    <div class="desglose-lista__fila">
                      <dt>Economy</dt>
                      <dd>{{ reporte.adopcionCabina.economy }}</dd>
                    </div>
                    <div class="desglose-lista__fila">
                      <dt>Premium Economy</dt>
                      <dd>{{ reporte.adopcionCabina.premiumEconomy }}</dd>
                    </div>
                    <div class="desglose-lista__fila">
                      <dt>Business</dt>
                      <dd>{{ reporte.adopcionCabina.business }}</dd>
                    </div>
                  </dl>
                </article>

                <article class="desglose-card desglose-card--compacta">
                  <span class="desglose-card__subtitulo">Adopción de Oferta Comercial</span>
                  <dl class="desglose-lista">
                    <div class="desglose-lista__fila">
                      <dt>Light</dt>
                      <dd>{{ reporte.adopcionTarifa.light }}</dd>
                    </div>
                    <div class="desglose-lista__fila">
                      <dt>Basic</dt>
                      <dd>{{ reporte.adopcionTarifa.basic }}</dd>
                    </div>
                    <div class="desglose-lista__fila">
                      <dt>Full</dt>
                      <dd>{{ reporte.adopcionTarifa.full }}</dd>
                    </div>
                  </dl>
                </article>
              </div>
            </section>

            <section class="reporte-seccion" aria-labelledby="titulo-rendimiento-rutas">
              <h2 id="titulo-rendimiento-rutas" class="reporte-seccion__titulo">
                Rendimiento de Rutas
              </h2>

              <div class="tabla-rutas__contenedor">
                <table class="tabla-rutas">
                  <thead>
                    <tr class="tabla-rutas__encabezado">
                      <th scope="col" class="tabla-rutas__th tabla-rutas__th--ranking">Ranking</th>
                      <th scope="col" class="tabla-rutas__th tabla-rutas__th--ruta">Ruta (Origen - Destino)</th>
                      <th scope="col" class="tabla-rutas__th tabla-rutas__th--cantidad">Cantidad</th>
                      <th scope="col" class="tabla-rutas__th tabla-rutas__th--participacion">Participación</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr
                      v-for="item in reporte.rendimientoRutas"
                      :key="item.ranking"
                      class="tabla-rutas__fila"
                    >
                      <td class="tabla-rutas__td">{{ item.ranking }}</td>
                      <td class="tabla-rutas__td">{{ item.ruta }}</td>
                      <td class="tabla-rutas__td tabla-rutas__td--num">{{ item.cantidad }}</td>
                      <td class="tabla-rutas__td tabla-rutas__td--num">
                        {{ item.participacion.toFixed(1) }}%
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
          </template>
        </section>
      </div>
    </main>

    <FooterReportes />
  </div>
</template>

<style scoped>
/* Anula el ancho fijo de la plantilla inicial de Vite en src/style.css */
:global(#app) {
  width: 100%;
  border-inline: 0;
}

.pagina-ver-reporte {
  display: flex;
  flex-direction: column;
  width: 100%;
  min-height: 100svh;
  background: #ffffff;
  color: #1c1c1c;
  text-align: left;
  font-family: system-ui, 'Segoe UI', Roboto, sans-serif;
}

.ver-reporte {
  flex: 1 0 auto;
  width: 100%;
  padding: 1.35rem 3.25rem 2.25rem;
  box-sizing: border-box;
}

.ver-reporte__contenido {
  width: 100%;
  margin: 0 auto;
}

.ver-reporte__barra-superior {
  margin-bottom: 1.15rem;
}

.boton-volver {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  min-width: 170px;
  height: 36px;
  padding: 0 1.35rem;
  border: 0;
  border-radius: 6px;
  background: #005ce6;
  color: #ffffff;
  font-family: inherit;
  font-size: 0.84rem;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 150ms ease;
}

.boton-volver:hover {
  background: #00378a;
}

.boton-volver:focus-visible {
  outline: 2px solid #005ce6;
  outline-offset: 2px;
}

.alerta-info {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1rem;
  padding: 0.75rem 1rem;
  border-radius: 8px;
  border: 1px solid #bfdbfe;
  background: #eff6ff;
  color: #00378a;
  font-size: 0.875rem;
}

.alerta-info__cerrar {
  border: 0;
  background: transparent;
  color: inherit;
  font-size: 1.15rem;
  line-height: 1;
  cursor: pointer;
  padding: 0.15rem 0.35rem;
}

.reporte-tarjeta {
  width: 100%;
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  padding: 1.15rem 2.25rem 2rem;
  box-sizing: border-box;
}

.reporte-estado {
  padding: 2.5rem 1rem;
  text-align: center;
  color: #6b7280;
  font-size: 0.925rem;
}

.reporte-estado--error {
  color: #991b1b;
}

.boton-reintentar {
  margin-top: 0.75rem;
  padding: 0.4rem 0.9rem;
  border: 1px solid #dc2626;
  border-radius: 6px;
  background: #ffffff;
  color: #991b1b;
  font: inherit;
  font-size: 0.82rem;
  cursor: pointer;
}

.reporte-encabezado {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  margin-bottom: 1.75rem;
}

.reporte-encabezado__titulo {
  margin: 0 0 0.75rem;
  font-size: 1.05rem;
  font-weight: 700;
  letter-spacing: 0.01em;
  color: #1c1c1c;
}

.reporte-parametros {
  display: inline-block;
  padding: 0.65rem 1.15rem;
  border-radius: 6px;
  background: #d9d9d9;
  color: #1c1c1c;
  text-align: left;
  font-size: 0.76rem;
  line-height: 1.65;
}

.reporte-parametros__linea {
  margin: 0;
}

.reporte-parametros__linea + .reporte-parametros__linea {
  margin-top: 0.15rem;
}

.reporte-seccion {
  margin-bottom: 1.75rem;
}

.reporte-seccion:last-child {
  margin-bottom: 0;
}

.reporte-seccion__titulo {
  margin: 0 0 0.85rem;
  font-size: 0.92rem;
  font-weight: 700;
  color: #1c1c1c;
}

.resumen-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1.15rem;
  max-width: 1120px;
}

.metrica-card {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 1.45rem 1.6rem;
  border: 1px solid #f0f2f5;
  border-radius: 10px;
  background: #ffffff;
  box-shadow: 0 2px 10px rgba(15, 23, 42, 0.06);
}

.metrica-card__etiqueta {
  font-size: 0.78rem;
  color: #7c8594;
}

.metrica-card__valor {
  font-size: 1.4rem;
  font-weight: 700;
  line-height: 1.2;
  color: #111827;
}

.desglose-fila {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 1rem;
}

.desglose-card {
  min-width: 265px;
  padding: 1.25rem 1.45rem;
  border: 1px solid #f0f2f5;
  border-radius: 10px;
  background: #ffffff;
  box-shadow: 0 2px 10px rgba(15, 23, 42, 0.06);
  box-sizing: border-box;
}

.desglose-card--compacta {
  min-width: 190px;
}

.desglose-card__subtitulo {
  display: block;
  margin-bottom: 0.65rem;
  font-size: 0.68rem;
  color: #909090;
}

.desglose-lista {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
  margin: 0;
}

.desglose-lista__fila {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1.75rem;
  font-size: 1rem;
  font-weight: 700;
  color: #111827;
}

.desglose-lista__fila dt {
  margin: 0;
}

.desglose-lista__fila dd {
  margin: 0;
  font-variant-numeric: tabular-nums;
}

.tabla-rutas__contenedor {
  width: 100%;
  overflow-x: auto;
}

.tabla-rutas {
  width: 100%;
  border-collapse: collapse;
}

.tabla-rutas__encabezado {
  background: #f3f4f6;
}

.tabla-rutas__th {
  padding: 0.75rem 1.15rem;
  font-size: 0.76rem;
  font-weight: 700;
  color: #1c1c1c;
  text-align: left;
  white-space: nowrap;
}

.tabla-rutas__th--ranking {
  width: 24%;
}

.tabla-rutas__th--ruta {
  width: 30%;
}

.tabla-rutas__th--cantidad {
  width: 28%;
}

.tabla-rutas__th--participacion {
  width: 18%;
}

.tabla-rutas__td--num {
  font-variant-numeric: tabular-nums;
}

.tabla-rutas__fila {
  border-bottom: 1px solid #eef0f4;
}

.tabla-rutas__fila:last-child {
  border-bottom: 0;
}

.tabla-rutas__td {
  padding: 0.8rem 1.15rem;
  font-size: 0.84rem;
  color: #1c1c1c;
}

@media (max-width: 900px) {
  .resumen-grid {
    grid-template-columns: 1fr;
  }

  .desglose-card,
  .desglose-card--compacta {
    flex: 1 1 240px;
  }
}

@media (max-width: 640px) {
  .ver-reporte {
    padding: 1.15rem 1rem 2rem;
  }

  .reporte-tarjeta {
    padding: 1.15rem 1rem 1.5rem;
  }
}
</style>
