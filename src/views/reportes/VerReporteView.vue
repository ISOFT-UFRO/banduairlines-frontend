<script setup lang="ts">
import { inject, onMounted, ref } from 'vue'
import { routeLocationKey, routerKey } from 'vue-router'
import FooterReportes from '../../components/reportes/FooterReportes.vue'
import HeaderReportes from '../../components/reportes/HeaderReportes.vue'
import { obtenerDetalleReporte } from '../../services/reportes/verReporteService'
import type { ReporteDetalle } from '../../types/reportes/verReporte'
import '../../styles/reportes.css'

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

const route = inject(routeLocationKey, null)
const router = inject(routerKey, null)

const reporte = ref<ReporteDetalle | null>(null)
const cargando = ref(false)
const errorCarga = ref<string | null>(null)
const aviso = ref<string | null>(null)

function formatearMoneda(monto: number): string {
  return `$${new Intl.NumberFormat('es-CL').format(monto)}`
}

function formatearNumero(valor: number): string {
  return new Intl.NumberFormat('es-CL').format(valor)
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
  if (route?.name === 'reportes-detalle' && router) {
    void router.push({ name: 'reportes' })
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
  <div class="pagina-ver-reporte modulo-reportes">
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
                    {{ formatearNumero(reporte.resumenEjecutivo.ventasConcretadas) }} Operaciones Aéreas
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
                      <dd>{{ formatearNumero(reporte.desgloseDemografico.adultos) }}</dd>
                    </div>
                    <div class="desglose-lista__fila">
                      <dt>Niños (2 - 11 años)</dt>
                      <dd>{{ formatearNumero(reporte.desgloseDemografico.ninos) }}</dd>
                    </div>
                    <div class="desglose-lista__fila">
                      <dt>Bebés (Menores 2 años)</dt>
                      <dd>{{ formatearNumero(reporte.desgloseDemografico.bebes) }}</dd>
                    </div>
                  </dl>
                </article>

                <article class="desglose-card">
                  <span class="desglose-card__subtitulo">Clase de Cabina</span>
                  <dl class="desglose-lista">
                    <div class="desglose-lista__fila">
                      <dt>Economy</dt>
                      <dd>{{ formatearNumero(reporte.adopcionCabina.economy) }}</dd>
                    </div>
                    <div class="desglose-lista__fila">
                      <dt>Premium Economy</dt>
                      <dd>{{ formatearNumero(reporte.adopcionCabina.premiumEconomy) }}</dd>
                    </div>
                    <div class="desglose-lista__fila">
                      <dt>Business</dt>
                      <dd>{{ formatearNumero(reporte.adopcionCabina.business) }}</dd>
                    </div>
                  </dl>
                </article>

                <article class="desglose-card desglose-card--compacta">
                  <span class="desglose-card__subtitulo">Familia Tarifaria</span>
                  <dl class="desglose-lista">
                    <div class="desglose-lista__fila">
                      <dt>Light</dt>
                      <dd>{{ formatearNumero(reporte.adopcionTarifa.light) }}</dd>
                    </div>
                    <div class="desglose-lista__fila">
                      <dt>Basic</dt>
                      <dd>{{ formatearNumero(reporte.adopcionTarifa.basic) }}</dd>
                    </div>
                    <div class="desglose-lista__fila">
                      <dt>Full</dt>
                      <dd>{{ formatearNumero(reporte.adopcionTarifa.full) }}</dd>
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
                      <td class="tabla-rutas__td tabla-rutas__td--num">{{ formatearNumero(item.cantidad) }}</td>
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
