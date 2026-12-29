<script setup lang="ts">
import { computed, nextTick, onMounted, ref, toRef, watch } from 'vue'
import { useRouter, type RouteLocationRaw } from 'vue-router'
import FooterGlobal from '../../core/FooterGlobal.vue'
import NavbarGlobal from '../../core/NavbarGlobal.vue'
import AlertaAviso from '../../components/checkin/base/AlertaAviso.vue'
import BotonAccion from '../../components/checkin/base/BotonAccion.vue'
import MigaPan from '../../components/checkin/base/MigaPan.vue'
import CancelacionExitosa from '../../components/checkin/cancelacion/CancelacionExitosa.vue'
import CancelacionFueraDePlazo from '../../components/checkin/cancelacion/CancelacionFueraDePlazo.vue'
import ErrorEmisionCupones from '../../components/checkin/cancelacion/ErrorEmisionCupones.vue'
import FormularioCancelacion from '../../components/checkin/cancelacion/FormularioCancelacion.vue'
import ModalConfirmarCancelacion from '../../components/checkin/cancelacion/ModalConfirmarCancelacion.vue'
import ResumenReembolso from '../../components/checkin/cancelacion/ResumenReembolso.vue'
import RevisionPasajerosCheckin from '../../components/checkin/cancelacion/RevisionPasajerosCheckin.vue'
import { useCancelacionReserva } from '../../composables/checkin/useCancelacionReserva'
import { useReloj } from '../../composables/checkin/useReloj'
import { cancelacionService, type CancelacionService } from '../../services/checkin/index'
import { borrarReserva } from '../../services/checkin/reservaGuardada'
import type { DestinoNavegacion, ElementoMigaPan } from '../../types/checkin/navegacion'
import '../../styles/checkin.css'


const props = withDefaults(
  defineProps<{
    pnr: string
    esVisitante?: boolean
    servicio?: CancelacionService
  }>(),
  {
    esVisitante: false,
    servicio: () => cancelacionService,
  },
)

const ahora = useReloj()
const cancelacion = useCancelacionReserva(toRef(props, 'pnr'), props.servicio, ahora)
const {
  paso,
  reserva,
  resultado,
  intentoFallido,
  mensajeErrorCarga,
  codigoErrorCarga,
  modalAbierto,
  procesando,
  formulario,
  conCheckin,
  conCupon,
  cantidadCupones,
  hayPasajerosConCheckin,
  correoEnvio,
  vencimientoEjemplo,
} = cancelacion

const raiz = ref<HTMLElement | null>(null)

const migaPan = computed<ElementoMigaPan[]>(() => [
  { etiqueta: 'Mis reservas', destino: 'mis-reservas' },
  { etiqueta: props.pnr, destino: 'detalle-reserva' },
  { etiqueta: paso.value === 'exitosa' ? 'Cancelación confirmada' : 'Cancelar reserva' },
])

const subtitulo = computed(() =>
  hayPasajerosConCheckin.value
    ? 'Revisa el detalle antes de continuar. Esta acción no se puede deshacer.'
    : 'Si tu tarifa lo permite, recibirás un cupón por pasajero para tu próxima compra. Esta acción no se puede deshacer.',
)

// Check-In aún no tiene pantalla de detalle de reserva: se vuelve a la lista, donde está su tarjeta.
// 'reservar-vuelos' va al inicio, que es la búsqueda de vuelos.
const RUTA_POR_DESTINO: Record<DestinoNavegacion, RouteLocationRaw> = {
  'mis-reservas': { name: 'checkin-reservas' },
  'detalle-reserva': { name: 'checkin-reservas' },
  inicio: '/',
  'reservar-vuelos': '/',
  'iniciar-sesion': '/cuentas/inicio-sesion',
  'buscar-reserva': { name: 'checkin-formulario' },
}

const router = useRouter()

function navegar(destino: DestinoNavegacion) {
  router.push(RUTA_POR_DESTINO[destino])
}

const noCancelable = computed(() => codigoErrorCarga.value === 'RESERVA_NO_CANCELABLE')

// Salida del error cuando volver a cargar no cambia nada; null si se puede reintentar.
const accionError = computed<{ etiqueta: string; destino: DestinoNavegacion } | null>(() => {
  if (codigoErrorCarga.value === 'NO_AUTENTICADO') return { etiqueta: 'Iniciar sesión', destino: 'iniciar-sesion' }
  if (codigoErrorCarga.value === 'RESERVA_NO_ENCONTRADA' && props.esVisitante) {
    return { etiqueta: 'Buscar mi reserva', destino: 'buscar-reserva' }
  }
  return null
})

function descargarCupones() {
  // Provisorio: el navegador permite "Guardar como PDF" desde la impresión.
  window.print()
}

watch(paso, async (nuevo, anterior) => {
  // La copia de la reserva que guardó el formulario de visitante ya no es válida.
  if (nuevo === 'exitosa') borrarReserva(props.pnr)
  if (anterior === 'cargando' || nuevo === 'cargando') return
  await nextTick()
  raiz.value?.querySelector<HTMLElement>('h1')?.focus()
  raiz.value?.scrollIntoView({ block: 'start' })
})

onMounted(cancelacion.cargar)
watch(() => props.pnr, cancelacion.cargar)
</script>

<template>
  <div class="checkin-marco">
    <NavbarGlobal />
    <div ref="raiz" class="checkin-modulo cancelar-reserva">
      <div class="cancelar-reserva__contenido">
        <MigaPan :elementos="migaPan" @navegar="navegar" />

        <p v-if="paso === 'cargando'" class="cancelar-reserva__cargando" role="status">Cargando tu reserva…</p>

        <div v-else-if="paso === 'error-carga'" class="cancelar-reserva__error" role="alert">
          <AlertaAviso
            tono="peligro"
            :titulo="noCancelable ? 'Esta reserva no se puede cancelar' : 'No pudimos continuar con la cancelación'"
          >
            {{ mensajeErrorCarga }}
          </AlertaAviso>
          <div class="cancelar-reserva__acciones">
            <BotonAccion v-if="accionError" variante="primario" @click="navegar(accionError.destino)">
              {{ accionError.etiqueta }}
            </BotonAccion>
            <BotonAccion v-else-if="!noCancelable" variante="primario" @click="cancelacion.cargar">Reintentar</BotonAccion>
            <BotonAccion :variante="noCancelable ? 'primario' : 'secundario'" @click="navegar('detalle-reserva')">
              Volver a la reserva
            </BotonAccion>
          </div>
        </div>

        <template v-else-if="reserva">
          <template v-if="paso === 'revision'">
            <header class="cancelar-reserva__encabezado">
              <h1 class="cancelar-reserva__titulo" tabindex="-1">Cancelar reserva {{ reserva.pnr }}</h1>
              <p class="cancelar-reserva__subtitulo">{{ subtitulo }}</p>
            </header>

            <RevisionPasajerosCheckin
              v-if="hayPasajerosConCheckin"
              v-model:acepta-sin-cupon="formulario.aceptaSinCupon"
              :reserva="reserva"
              :pasajeros-con-checkin="conCheckin"
              :pasajeros-con-cupon="conCupon"
              @continuar="cancelacion.abrirConfirmacion"
              @volver="navegar('detalle-reserva')"
            />

            <div v-else class="cancelar-reserva__columnas">
              <div class="cancelar-reserva__principal">
                <ResumenReembolso
                  :pack="reserva.pack"
                  :cantidad-cupones="cantidadCupones"
                  :vencimiento-ejemplo="vencimientoEjemplo"
                />
                <FormularioCancelacion
                  v-model:motivo="formulario.motivo"
                  v-model:acepta-condiciones="formulario.aceptaCondiciones"
                  :con-cupones="cantidadCupones > 0"
                  :correo-envio="correoEnvio"
                  @volver="navegar('detalle-reserva')"
                  @confirmar="cancelacion.abrirConfirmacion"
                />
              </div>
            </div>

            <ModalConfirmarCancelacion
              :abierto="modalAbierto"
              :reserva="reserva"
              :cantidad-cupones="cantidadCupones"
              :correo-envio="correoEnvio"
              :procesando="procesando"
              @cerrar="cancelacion.cerrarConfirmacion"
              @confirmar="cancelacion.confirmarCancelacion"
            />
          </template>

          <CancelacionExitosa
            v-else-if="paso === 'exitosa' && resultado"
            :resultado="resultado"
            :reserva="reserva"
            :es-visitante="esVisitante"
            @navegar="navegar"
            @descargar="descargarCupones"
          />

          <CancelacionFueraDePlazo
            v-else-if="paso === 'fuera-de-plazo'"
            :reserva="reserva"
            :ahora="ahora"
            @navegar="navegar"
          />

          <ErrorEmisionCupones
            v-else-if="paso === 'error-emision' && intentoFallido"
            :pnr="reserva.pnr"
            :intento="intentoFallido"
            :reintentando="procesando"
            @reintentar="cancelacion.confirmarCancelacion"
            @navegar="navegar"
          />
        </template>
      </div>
    </div>
    <FooterGlobal />
  </div>
</template>

<style scoped>
.checkin-marco {
  display: flex;
  flex-direction: column;
  min-height: 100dvh;
}

.cancelar-reserva {
  flex: 1;
  min-height: 0;
  padding: 36px 24px 64px;
}

.cancelar-reserva__contenido {
  display: flex;
  flex-direction: column;
  gap: var(--espacio-seccion);
  max-width: 1200px;
  margin: 0 auto;
}

.cancelar-reserva__encabezado {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.cancelar-reserva__titulo {
  margin: 0;
  font-family: var(--font-family-base);
  font-size: var(--font-size-3xl);
  font-weight: var(--font-weight-bold);
  line-height: var(--line-height-tight);
  letter-spacing: var(--letter-spacing-normal);
  color: var(--color-navy);
}

.cancelar-reserva__titulo:focus {
  outline: none;
}

.cancelar-reserva__subtitulo {
  margin: 0;
  font-size: var(--font-size-base);
  line-height: var(--line-height-normal);
  color: var(--color-texto-secundario);
}

.cancelar-reserva__columnas {
  display: grid;
  grid-template-columns: minmax(0, 776fr) minmax(0, 400fr);
  gap: var(--espacio-seccion);
}

.cancelar-reserva__principal {
  display: flex;
  flex-direction: column;
  gap: var(--espacio-seccion);
}

.cancelar-reserva__cargando {
  margin: 0;
  color: var(--color-texto-secundario);
}

.cancelar-reserva__error {
  display: flex;
  flex-direction: column;
  gap: 16px;
  max-width: 776px;
}

.cancelar-reserva__acciones {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

@media (max-width: 960px) {
  .cancelar-reserva__columnas {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media print {
  .checkin-marco > :deep(.cabecera-global),
  .checkin-marco > :deep(.pie-global) {
    display: none;
  }
}
</style>
