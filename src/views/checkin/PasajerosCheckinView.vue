<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import FooterGlobal from '../../core/FooterGlobal.vue'
import NavbarGlobal from '../../core/NavbarGlobal.vue'
import BotonAccion from '../../components/checkin/base/BotonAccion.vue'
import InsigniaEstado from '../../components/checkin/base/InsigniaEstado.vue'
import ModalDialogo from '../../components/checkin/base/ModalDialogo.vue'
import {
  listarPasajerosUsuario,
  realizarCheckinUsuario,
  type PasajeroCheckin,
} from '../../services/checkin/usuarioCheckinService'
import { SesionRequeridaError } from '../../services/checkin/sesion'
import '../../styles/checkin.css'

const route = useRoute()

const codigo = computed(() =>
  typeof route.query.codigo === 'string' ? route.query.codigo.trim().toUpperCase() : '',
)
const pasajeros = ref<PasajeroCheckin[]>([])
const seleccionados = ref<number[]>([])
const cargando = ref(false)
const enviando = ref(false)
const modalAbierto = ref(false)
const error = ref<string | null>(null)
const exito = ref<string | null>(null)
let solicitudActual = 0

function yaRealizoCheckin(pasajero: PasajeroCheckin): boolean {
  return pasajero.check_in === true || pasajero.check_in === 'REALIZADO'
}

function mensajeDeError(errorRecibido: unknown, accion: 'cargar' | 'confirmar'): string {
  if (errorRecibido instanceof SesionRequeridaError) {
    return 'Tu sesión no está disponible o expiró. Inicia sesión nuevamente para continuar.'
  }
  if (errorRecibido instanceof Error) return errorRecibido.message
  return accion === 'cargar'
    ? 'No pudimos cargar los pasajeros. Intenta nuevamente.'
    : 'No pudimos realizar el check-in. Intenta nuevamente.'
}

async function cargarPasajeros(pnr: string): Promise<void> {
  const solicitud = ++solicitudActual
  seleccionados.value = []
  error.value = null
  exito.value = null

  if (!pnr) {
    pasajeros.value = []
    cargando.value = false
    error.value = 'La reserva no existe'
    return
  }

  cargando.value = true
  try {
    const resultado = await listarPasajerosUsuario(pnr)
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

watch(codigo, cargarPasajeros, { immediate: true })

function abrirConfirmacion(): void {
  error.value = null
  modalAbierto.value = true
}

async function confirmarCheckin(): Promise<void> {
  if (enviando.value || seleccionados.value.length === 0 || !codigo.value) return

  const indicesSeleccionados = [...seleccionados.value]
  const pasajerosSeleccionados = indicesSeleccionados
    .map((indice) => pasajeros.value[indice])
    .filter((pasajero): pasajero is PasajeroCheckin => Boolean(pasajero))
    .map(({ nombres, apellidos }) => ({ nombres, apellidos }))

  if (pasajerosSeleccionados.length === 0) return

  enviando.value = true
  error.value = null
  try {
    await realizarCheckinUsuario(codigo.value, pasajerosSeleccionados)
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

    <main class="pagina-checkin">
        <div class="pagina-checkin__contenido">
          <header class="pagina-checkin__encabezado">
            <nav class="migas" aria-label="Migas de pan">
              <RouterLink :to="{ name: 'checkin-reservas' }">Mis reservas</RouterLink>
              <span aria-hidden="true">›</span>
              <span>{{ codigo || 'Reserva' }}</span>
              <span aria-hidden="true">›</span>
              <span>Check In</span>
            </nav>
            <h1 class="pagina-checkin__titulo">Check In</h1>
            <p class="pagina-checkin__subtitulo">Selecciona quienes abordarán.</p>
          </header>

          <p v-if="exito" class="notificacion notificacion--exito" role="status">{{ exito }}</p>
          <p v-if="error" class="notificacion notificacion--error" role="alert">{{ error }}</p>

          <div class="pagina-checkin__columnas">
            <section class="panel-pasajeros" aria-labelledby="titulo-pasajeros">
              <h2 id="titulo-pasajeros" class="panel-pasajeros__titulo">Pasajeros</h2>

              <p v-if="cargando" class="mensaje-lista" role="status">Cargando pasajeros...</p>
              <p v-else-if="error && pasajeros.length === 0" class="mensaje-lista">
                No se pudo mostrar la lista de pasajeros.
                <button class="boton-reintentar" type="button" @click="cargarPasajeros(codigo)">
                  Reintentar
                </button>
              </p>
              <p v-else-if="pasajeros.length === 0" class="mensaje-lista">
                No hay pasajeros disponibles para realizar el check-in.
              </p>
              <template v-else>
                <div class="tabla-contenedor">
                  <table class="tabla-pasajeros">
                    <thead>
                      <tr>
                        <th scope="col">Pasajero</th>
                        <th scope="col">Estado</th>
                        <th scope="col" class="tabla-pasajeros__seleccion">Check In</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr
                        v-for="(pasajero, indice) in pasajeros"
                        :key="`${pasajero.nombres}-${pasajero.apellidos}-${indice}`"
                      >
                        <th scope="row" class="tabla-pasajeros__nombre">
                          {{ pasajero.nombres }} {{ pasajero.apellidos }}
                        </th>
                        <td>
                          <InsigniaEstado :tono="yaRealizoCheckin(pasajero) ? 'exito' : 'neutro'">
                            {{ yaRealizoCheckin(pasajero) ? 'Check-in realizado' : 'Sin check-in' }}
                          </InsigniaEstado>
                        </td>
                        <td class="tabla-pasajeros__seleccion">
                          <input
                            v-model="seleccionados"
                            type="checkbox"
                            :value="indice"
                            :disabled="yaRealizoCheckin(pasajero)"
                            :aria-label="`Seleccionar a ${pasajero.nombres} ${pasajero.apellidos} para el check-in`"
                          />
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <div class="panel-pasajeros__acciones">
                  <RouterLink class="boton-cancelar" :to="{ name: 'checkin-reservas' }">
                    Cancelar
                  </RouterLink>
                  <BotonAccion
                    variante="primario"
                    :deshabilitado="seleccionados.length === 0 || cargando"
                    @click="abrirConfirmacion"
                  >
                    Finalizar Check-In
                  </BotonAccion>
                </div>
              </template>
            </section>

            <aside class="panel-recordatorio" aria-label="Información del check-in">
              <p class="panel-recordatorio__marca">BANDUAIRLINES · CHECK IN</p>
              <h2 class="panel-recordatorio__titulo">Realiza tu checkin</h2>
              <svg
                class="panel-recordatorio__reloj"
                viewBox="0 0 100 100"
                role="img"
                aria-label="Reloj"
              >
                <circle cx="50" cy="50" r="42" />
                <path d="M50 25v27l18 13" />
              </svg>
              <p class="panel-recordatorio__texto">
                Recuerda que solo puedes realizar Check-In hasta <strong>1h</strong> antes del vuelo
              </p>
            </aside>
          </div>
        </div>

        <div class="modal-checkin">
          <ModalDialogo
            :abierto="modalAbierto"
            titulo="¿Estás Seguro?"
            :bloqueado="enviando"
            @cerrar="modalAbierto = false"
          >
            <p class="modal-checkin__marca">BANDUAIRLINES · CHECK IN</p>
            <p class="modal-checkin__texto">Una vez confirmes tu check-in ¡no lo podrás modificar!</p>
            <div class="modal-checkin__acciones">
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

.pagina-checkin {
  flex: 1;
  min-height: 0;
  padding: 38px 0 56px;
  background: var(--color-bg-muted);
}

.pagina-checkin__contenido {
  width: min(1180px, calc(100% - 72px));
  margin: 0 auto;
}

.pagina-checkin__encabezado {
  margin-bottom: 16px;
}

.migas {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 4px;
  font-size: var(--font-size-2xs);
  line-height: var(--line-height-normal);
  color: var(--color-text-muted);
}

.migas a {
  color: inherit;
  text-decoration: none;
}

.migas a:hover {
  text-decoration: underline;
}

.pagina-checkin__titulo {
  margin: 0;
  color: var(--color-navy);
  font-size: var(--font-size-2xl);
  font-weight: var(--font-weight-bold);
  line-height: var(--line-height-tight);
}

.pagina-checkin__subtitulo {
  margin: 4px 0 0;
  color: var(--color-texto-secundario);
  font-size: var(--font-size-sm);
}

.pagina-checkin__columnas {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 240px;
  align-items: start;
  gap: 16px;
}

.panel-pasajeros,
.panel-recordatorio {
  border-radius: 12px;
  background: var(--color-bg-surface);
  box-shadow: var(--shadow-md);
}

.panel-pasajeros {
  min-width: 0;
  padding: 16px 18px 14px;
}

.panel-pasajeros__titulo {
  margin: 0 0 8px;
  color: var(--color-navy);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
  line-height: var(--line-height-normal);
}

.tabla-contenedor {
  overflow-x: auto;
}

.tabla-pasajeros {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--font-size-xs);
}

.tabla-pasajeros th,
.tabla-pasajeros td {
  padding: 8px 0;
  border-bottom: 1px solid var(--color-border);
  text-align: left;
  vertical-align: middle;
}

.tabla-pasajeros thead th {
  padding-top: 0;
  color: var(--color-texto-secundario);
  font-size: var(--font-size-2xs);
  font-weight: var(--font-weight-medium);
}

.tabla-pasajeros__nombre {
  min-width: 130px;
  font-weight: var(--font-weight-semibold);
}

.tabla-pasajeros__seleccion {
  width: 56px;
  text-align: right !important;
}

.tabla-pasajeros__seleccion input {
  width: 16px;
  height: 16px;
  margin: 0 1px 0 0;
  accent-color: var(--color-primario);
  vertical-align: middle;
}

.panel-pasajeros__acciones {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding-top: 8px;
}

.boton-cancelar {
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

.boton-cancelar:hover {
  background: var(--color-info-suave);
}

.panel-pasajeros__acciones :deep(.boton) {
  min-height: 36px;
  padding: 7px 14px;
  font-size: var(--font-size-xs);
}

.mensaje-lista {
  margin: 0;
  padding: 18px 0;
  color: var(--color-texto-secundario);
  font-size: var(--font-size-sm);
}

.boton-reintentar {
  margin-left: 6px;
  padding: 0;
  border: 0;
  background: none;
  color: var(--color-primario);
  font: inherit;
  text-decoration: underline;
  cursor: pointer;
}

.panel-recordatorio {
  display: flex;
  min-height: 224px;
  flex-direction: column;
  align-items: center;
  padding: 24px 18px;
  text-align: center;
}

.panel-recordatorio__marca,
.modal-checkin__marca {
  margin: 0;
  color: var(--color-primario);
  font-size: var(--font-size-2xs);
  font-weight: var(--font-weight-bold);
  line-height: var(--line-height-tight);
}

.panel-recordatorio__titulo {
  margin: 8px 0 12px;
  color: var(--color-text-primary);
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
  line-height: var(--line-height-normal);
}

.panel-recordatorio__reloj {
  width: 96px;
  height: 96px;
  fill: none;
  stroke: var(--color-text-placeholder);
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 6;
}

.panel-recordatorio__texto {
  margin: 16px 0 0;
  color: var(--color-text-primary);
  font-size: var(--font-size-2xs);
  line-height: var(--line-height-normal);
}

.notificacion {
  margin: 0 0 12px;
  padding: 10px 12px;
  border: 1px solid;
  border-radius: 8px;
  background: var(--color-bg-surface);
  font-size: var(--font-size-sm);
}

.notificacion--exito {
  border-color: var(--color-exito);
  color: var(--color-exito);
}

.notificacion--error {
  border-color: var(--color-peligro);
  color: var(--color-peligro);
}

.modal-checkin :deep(.modal) {
  width: min(440px, calc(100vw - 32px));
  padding: 24px;
}

.modal-checkin__marca {
  margin-top: -10px;
  text-align: center;
}

.modal-checkin__texto {
  margin: -8px 0 0;
  color: var(--color-text-primary);
  font-size: var(--font-size-sm);
  line-height: var(--line-height-normal);
}

.modal-checkin__acciones {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.modal-checkin__acciones :deep(.boton) {
  min-height: 38px;
  padding: 8px 14px;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
}

@media (max-width: 760px) {
  .pagina-checkin {
    padding: 24px 0 40px;
  }

  .pagina-checkin__columnas {
    grid-template-columns: minmax(0, 1fr);
  }

  .panel-recordatorio {
    min-height: auto;
  }

  .panel-recordatorio__reloj {
    width: 80px;
    height: 80px;
  }
}

@media (max-width: 860px) {
  .pagina-checkin__contenido {
    width: calc(100% - 32px);
  }
}
</style>
