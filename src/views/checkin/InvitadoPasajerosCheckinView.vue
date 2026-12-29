<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import FooterGlobal from '../../core/FooterGlobal.vue'
import NavbarGlobal from '../../core/NavbarGlobal.vue'
import BotonAccion from '../../components/checkin/base/BotonAccion.vue'
import InsigniaEstado from '../../components/checkin/base/InsigniaEstado.vue'
import ModalDialogo from '../../components/checkin/base/ModalDialogo.vue'
import {
  listarPasajerosInvitado,
  realizarCheckinInvitado,
  type PasajeroInvitadoCheckin,
} from '../../services/checkin/invitadoCheckinService'
import '../../styles/checkin.css'

const route = useRoute()

const pnr = computed(() =>
  typeof route.query.pnr === 'string' ? route.query.pnr.trim().toUpperCase() : '',
)
const apellidos = computed(() =>
  typeof route.query.apellidos === 'string' ? route.query.apellidos.trim() : '',
)
const pasajeros = ref<PasajeroInvitadoCheckin[]>([])
const seleccionados = ref<number[]>([])
const cargando = ref(false)
const enviando = ref(false)
const modalAbierto = ref(false)
const error = ref<string | null>(null)
const exito = ref<string | null>(null)
let solicitudActual = 0

function yaRealizoCheckin(pasajero: PasajeroInvitadoCheckin): boolean {
  return pasajero.check_in === true || pasajero.check_in === 'REALIZADO'
}

function mensajeDeError(errorRecibido: unknown, accion: 'cargar' | 'confirmar'): string {
  if (errorRecibido instanceof Error) return errorRecibido.message
  return accion === 'cargar'
    ? 'No pudimos cargar los pasajeros. Intenta nuevamente.'
    : 'No pudimos realizar el check-in. Intenta nuevamente.'
}

async function cargarPasajeros(): Promise<void> {
  const solicitud = ++solicitudActual
  seleccionados.value = []
  error.value = null
  exito.value = null

  if (!pnr.value || !apellidos.value) {
    pasajeros.value = []
    cargando.value = false
    error.value = 'Faltan el PNR o los apellidos de la reserva. Vuelve al formulario para continuar.'
    return
  }

  cargando.value = true
  try {
    const resultado = await listarPasajerosInvitado(pnr.value, apellidos.value)
    if (solicitud === solicitudActual) pasajeros.value = resultado
  } catch (errorRecibido: unknown) {
    if (solicitud === solicitudActual) {
      pasajeros.value = []
      error.value = mensajeDeError(errorRecibido, 'cargar')
    }
  } finally {
    if (solicitud === solicitudActual) cargando.value = false
  }
}

watch([pnr, apellidos], cargarPasajeros, { immediate: true })

function abrirConfirmacion(): void {
  if (seleccionados.value.length === 0 || enviando.value) return
  error.value = null
  modalAbierto.value = true
}

async function confirmarCheckin(): Promise<void> {
  if (enviando.value || seleccionados.value.length === 0 || !pnr.value || !apellidos.value) return

  const indicesSeleccionados = [...seleccionados.value]
  const pasajerosSeleccionados = indicesSeleccionados
    .map((indice) => pasajeros.value[indice])
    .filter((pasajero): pasajero is PasajeroInvitadoCheckin => Boolean(pasajero))
    .map(({ nombres, apellidos: apellidoPasajero }) => ({
      nombres,
      apellidos: apellidoPasajero,
    }))

  if (pasajerosSeleccionados.length === 0) return

  enviando.value = true
  error.value = null
  try {
    await realizarCheckinInvitado(pnr.value, apellidos.value, pasajerosSeleccionados)
    for (const indice of indicesSeleccionados) {
      const pasajero = pasajeros.value[indice]
      if (pasajero) pasajero.check_in = 'REALIZADO'
    }
    seleccionados.value = []
    exito.value = `Check-in realizado correctamente para ${pasajerosSeleccionados.length} ${
      pasajerosSeleccionados.length === 1 ? 'pasajero' : 'pasajeros'
    }.`
    modalAbierto.value = false
  } catch (errorRecibido: unknown) {
    error.value = mensajeDeError(errorRecibido, 'confirmar')
    modalAbierto.value = false
  } finally {
    enviando.value = false
  }
}
</script>

<template>
  <div class="checkin-modulo checkin-marco">
    <NavbarGlobal />

    <main class="pagina-invitado">
      <div class="pagina-invitado__contenido">
        <header class="pagina-invitado__encabezado">
          <nav class="migas-invitado" aria-label="Migas de pan">
            <RouterLink :to="{ name: 'checkin-invitado-formulario' }">Buscar reserva</RouterLink>
            <span aria-hidden="true">›</span>
            <span>{{ pnr || 'Reserva' }}</span>
            <span aria-hidden="true">›</span>
            <span>Check In</span>
          </nav>
          <h1 class="pagina-invitado__titulo">Check In</h1>
          <p class="pagina-invitado__subtitulo">Selecciona quiénes abordarán.</p>
        </header>

        <p v-if="exito" class="notificacion-invitado notificacion-invitado--exito" role="status">
          {{ exito }}
        </p>
        <p v-if="error" class="notificacion-invitado notificacion-invitado--error" role="alert">
          {{ error }}
          <RouterLink v-if="!pnr || !apellidos" :to="{ name: 'checkin-invitado-formulario' }">
            Volver al formulario
          </RouterLink>
        </p>

        <div class="columnas-invitado">
          <section class="panel-invitado" aria-labelledby="titulo-pasajeros-invitado">
            <h2 id="titulo-pasajeros-invitado" class="panel-invitado__titulo">Pasajeros</h2>

            <p v-if="cargando" class="mensaje-invitado" role="status">Cargando pasajeros...</p>
            <p v-else-if="error && pasajeros.length === 0" class="mensaje-invitado">
              No se pudo mostrar la lista de pasajeros.
              <button
                v-if="pnr && apellidos"
                class="boton-reintentar-invitado"
                type="button"
                @click="cargarPasajeros"
              >
                Reintentar
              </button>
            </p>
            <p v-else-if="pasajeros.length === 0" class="mensaje-invitado">
              No hay pasajeros disponibles para realizar el check-in.
            </p>
            <template v-else>
              <div class="tabla-invitado-contenedor">
                <table class="tabla-invitado">
                  <thead>
                    <tr>
                      <th scope="col">Pasajero</th>
                      <th scope="col">Estado</th>
                      <th scope="col" class="tabla-invitado__seleccion">Check In</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr
                      v-for="(pasajero, indice) in pasajeros"
                      :key="`${pasajero.nombres}-${pasajero.apellidos}-${indice}`"
                    >
                      <th scope="row" class="tabla-invitado__nombre">
                        {{ pasajero.nombres }} {{ pasajero.apellidos }}
                      </th>
                      <td>
                        <InsigniaEstado :tono="yaRealizoCheckin(pasajero) ? 'exito' : 'neutro'">
                          {{ yaRealizoCheckin(pasajero) ? 'Check-in realizado' : 'Sin check-in' }}
                        </InsigniaEstado>
                      </td>
                      <td class="tabla-invitado__seleccion">
                        <input
                          v-model="seleccionados"
                          type="checkbox"
                          :value="indice"
                          :disabled="yaRealizoCheckin(pasajero) || enviando"
                          :aria-label="`Seleccionar a ${pasajero.nombres} ${pasajero.apellidos} para el check-in`"
                        />
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div class="panel-invitado__acciones">
                <RouterLink class="boton-cancelar-invitado" :to="{ name: 'checkin-invitado-formulario' }">
                  Volver
                </RouterLink>
                <BotonAccion
                  variante="primario"
                  :deshabilitado="seleccionados.length === 0 || cargando || enviando"
                  @click="abrirConfirmacion"
                >
                  Realizar Check-In
                </BotonAccion>
              </div>
            </template>
          </section>

          <aside class="recordatorio-invitado" aria-label="Información del check-in">
            <p class="recordatorio-invitado__marca">BANDUAIRLINES · CHECK IN</p>
            <h2 class="recordatorio-invitado__titulo">Realiza tu check-in</h2>
            <svg class="recordatorio-invitado__reloj" viewBox="0 0 100 100" role="img" aria-label="Reloj">
              <circle cx="50" cy="50" r="42" />
              <path d="M50 25v27l18 13" />
            </svg>
            <p class="recordatorio-invitado__texto">
              Recuerda que solo puedes realizar Check-In hasta <strong>1h</strong> antes del vuelo.
            </p>
          </aside>
        </div>
      </div>

      <div class="modal-invitado">
        <ModalDialogo
          :abierto="modalAbierto"
          titulo="¿Estás Seguro?"
          :bloqueado="enviando"
          @cerrar="modalAbierto = false"
        >
          <p class="modal-invitado__marca">BANDUAIRLINES · CHECK IN</p>
          <p class="modal-invitado__texto">
            Una vez confirmes tu check-in ¡no lo podrás modificar!
          </p>
          <div class="modal-invitado__acciones">
            <BotonAccion variante="peligro" bloque :cargando="enviando" @click="confirmarCheckin">
              {{ enviando ? 'Confirmando...' : 'Confirmar' }}
            </BotonAccion>
            <BotonAccion
              variante="contorno"
              bloque
              :deshabilitado="enviando"
              @click="modalAbierto = false"
            >
              Cancelar
            </BotonAccion>
          </div>
        </ModalDialogo>
      </div>
    </main>

    <FooterGlobal />
  </div>
</template>

<style scoped>
.checkin-marco {
  display: flex;
  flex-direction: column;
  min-height: 100dvh;
}

.pagina-invitado {
  flex: 1;
  min-height: 0;
  padding: 38px 0 56px;
  background: var(--color-bg-muted);
}

.pagina-invitado__contenido {
  width: min(1180px, calc(100% - 72px));
  margin: 0 auto;
}

.pagina-invitado__encabezado {
  margin-bottom: 16px;
}

.migas-invitado {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 4px;
  color: var(--color-text-muted);
  font-size: var(--font-size-2xs);
  line-height: var(--line-height-normal);
}

.migas-invitado a {
  color: inherit;
  text-decoration: none;
}

.migas-invitado a:hover {
  text-decoration: underline;
}

.pagina-invitado__titulo {
  margin: 0;
  color: var(--color-navy);
  font-size: var(--font-size-2xl);
  font-weight: var(--font-weight-bold);
  line-height: var(--line-height-tight);
}

.pagina-invitado__subtitulo {
  margin: 4px 0 0;
  color: var(--color-texto-secundario);
  font-size: var(--font-size-sm);
}

.columnas-invitado {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 240px;
  align-items: start;
  gap: 16px;
}

.panel-invitado,
.recordatorio-invitado {
  border-radius: 12px;
  background: var(--color-bg-surface);
  box-shadow: var(--shadow-md);
}

.panel-invitado {
  min-width: 0;
  padding: 16px 18px 14px;
}

.panel-invitado__titulo {
  margin: 0 0 8px;
  color: var(--color-navy);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
  line-height: var(--line-height-normal);
}

.tabla-invitado-contenedor {
  overflow-x: auto;
}

.tabla-invitado {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--font-size-xs);
}

.tabla-invitado th,
.tabla-invitado td {
  padding: 8px 0;
  border-bottom: 1px solid var(--color-border);
  text-align: left;
  vertical-align: middle;
}

.tabla-invitado thead th {
  padding-top: 0;
  color: var(--color-texto-secundario);
  font-size: var(--font-size-2xs);
  font-weight: var(--font-weight-medium);
}

.tabla-invitado__nombre {
  min-width: 130px;
  font-weight: var(--font-weight-semibold);
}

.tabla-invitado__seleccion {
  width: 56px;
  text-align: right !important;
}

.tabla-invitado__seleccion input {
  width: 16px;
  height: 16px;
  margin: 0 1px 0 0;
  accent-color: var(--color-primario);
  vertical-align: middle;
}

.panel-invitado__acciones {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding-top: 8px;
}

.boton-cancelar-invitado {
  display: inline-flex;
  min-height: 36px;
  align-items: center;
  justify-content: center;
  padding: 7px 14px;
  border: 1px solid var(--color-primario);
  border-radius: 7px;
  background: var(--color-bg-surface);
  color: var(--color-primario);
  font-size: var(--font-size-xs);
  line-height: var(--line-height-normal);
  text-decoration: none;
}

.boton-cancelar-invitado:hover {
  background: var(--color-info-suave);
}

.panel-invitado__acciones :deep(.boton) {
  min-height: 36px;
  padding: 7px 14px;
  font-size: var(--font-size-xs);
}

.mensaje-invitado {
  margin: 0;
  padding: 18px 0;
  color: var(--color-texto-secundario);
  font-size: var(--font-size-sm);
}

.boton-reintentar-invitado {
  margin-left: 6px;
  padding: 0;
  border: 0;
  background: none;
  color: var(--color-primario);
  font: inherit;
  text-decoration: underline;
  cursor: pointer;
}

.recordatorio-invitado {
  display: flex;
  min-height: 224px;
  flex-direction: column;
  align-items: center;
  padding: 24px 18px;
  text-align: center;
}

.recordatorio-invitado__marca,
.modal-invitado__marca {
  margin: 0;
  color: var(--color-primario);
  font-size: var(--font-size-2xs);
  font-weight: var(--font-weight-bold);
  line-height: var(--line-height-tight);
}

.recordatorio-invitado__titulo {
  margin: 8px 0 12px;
  color: var(--color-text-primary);
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
  line-height: var(--line-height-normal);
}

.recordatorio-invitado__reloj {
  width: 96px;
  height: 96px;
  fill: none;
  stroke: var(--color-text-placeholder);
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 6;
}

.recordatorio-invitado__texto {
  margin: 16px 0 0;
  color: var(--color-text-primary);
  font-size: var(--font-size-2xs);
  line-height: var(--line-height-normal);
}

.notificacion-invitado {
  margin: 0 0 12px;
  padding: 10px 12px;
  border: 1px solid;
  border-radius: 8px;
  background: var(--color-bg-surface);
  font-size: var(--font-size-sm);
}

.notificacion-invitado--exito {
  border-color: var(--color-exito);
  color: var(--color-exito);
}

.notificacion-invitado--error {
  border-color: var(--color-peligro);
  color: var(--color-peligro);
}

.notificacion-invitado--error a {
  display: inline-block;
  margin-left: 4px;
  color: inherit;
  font-weight: var(--font-weight-semibold);
}

.modal-invitado :deep(.modal) {
  width: min(440px, calc(100vw - 32px));
  padding: 24px;
}

.modal-invitado__marca {
  margin-top: -10px;
  text-align: center;
}

.modal-invitado__texto {
  margin: -8px 0 0;
  color: var(--color-text-primary);
  font-size: var(--font-size-sm);
  line-height: var(--line-height-normal);
}

.modal-invitado__acciones {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.modal-invitado__acciones :deep(.boton) {
  min-height: 38px;
  padding: 8px 14px;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
}

@media (max-width: 860px) {
  .pagina-invitado__contenido {
    width: calc(100% - 32px);
  }
}

@media (max-width: 760px) {
  .pagina-invitado {
    padding: 24px 0 40px;
  }

  .columnas-invitado {
    grid-template-columns: minmax(0, 1fr);
  }

  .recordatorio-invitado {
    min-height: auto;
  }

  .recordatorio-invitado__reloj {
    width: 80px;
    height: 80px;
  }
}
</style>
