<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'

import PasosReserva from '../../components/reservas/PasosReserva.vue'
import { rutas, urlInicioSesion, usarNavegacion } from '../../composables/reservas/navegacion'
import { useReservaStore } from '../../composables/reservas/reserva'
import { ErrorApi } from '../../services/reservas/httpClient'
import { usarSesion } from '../../services/reservas/sesion'
import {
  formatearDuracion,
  formatearFechaLarga,
  formatearHora,
  minutosEntre,
  textoPasajeros,
} from '../../utils/reservas/formato'
import { seleccionDesdeQuery } from '../../utils/reservas/seleccion'
import { etiquetaIncluido } from '../../utils/reservas/servicios'

const reserva = useReservaStore()
const { router, route, irAPaso, limpiarSeleccionDeUrl } = usarNavegacion()
const { sesion, usuario } = usarSesion()

const cargando = ref(true)
const error = ref('')
/** Se entró sin selección de Búsqueda y sin una compra en curso. */
const sinCompra = ref(false)

async function preparar() {
  cargando.value = true
  error.value = ''
  sinCompra.value = false
  try {
    const elegido = seleccionDesdeQuery(route.query)
    if (elegido) {
      // Una selección nueva reemplaza a la anterior: se libera lo que estaba retenido.
      if (reserva.reservaId !== null) await reserva.abandonar()
      await reserva.iniciar(elegido)
      // Se quita la selección de la URL para que recargar no cree otra reserva.
      await limpiarSeleccionDeUrl()
    } else if (!reserva.hayReserva) {
      sinCompra.value = true
    } else {
      // Compra retenida por tiempo: al recargar se trae el estado real del servidor.
      await reserva.refrescar()
    }
  } catch (causa) {
    if (!(causa instanceof ErrorApi)) throw causa
    error.value = causa.message
  } finally {
    cargando.value = false
  }
}

onMounted(preparar)

const datos = computed(() => reserva.reserva)
const primero = computed(() => datos.value?.itinerario[0])
/** Tramos del primer sentido (la ida): el vuelo de vuelta no cuenta como escala. */
const tramosIda = computed(() => {
  const itinerario = datos.value?.itinerario ?? []
  return itinerario.filter((t) => t.sentido === itinerario[0]?.sentido)
})
const ultimo = computed(() => tramosIda.value.at(-1))
const vuelta = computed(() => (datos.value?.itinerario ?? []).filter((t) => !tramosIda.value.includes(t)))

function ciudad(codigo: string): string {
  return reserva.seleccion?.ciudades?.[codigo] ?? ''
}

const escalas = computed(() => {
  const n = tramosIda.value.length - 1
  if (n <= 0) return 'Directo'
  return n === 1 ? '1 escala' : `${n} escalas`
})

const codigosVuelo = computed(() => datos.value?.itinerario.map((t) => t.codigoVuelo).join(' + ') ?? '')

function continuar() {
  irAPaso('pasajeros')
}

function iniciarSesion() {
  void router.push(urlInicioSesion('pasajeros'))
}
</script>

<template>
  <div class="fondo-flujo">
    <div class="flujo">
      <PasosReserva :actual="0" />

      <p v-if="cargando" class="estado" role="status">Reservando tu selección…</p>

      <div v-else-if="error" class="aviso aviso-error bloque-error" role="alert">
        <span>{{ error }}</span>
        <RouterLink :to="rutas.inicio" class="enlace-subrayado">Volver a buscar</RouterLink>
      </div>

      <div v-else-if="sinCompra" class="aviso aviso-info bloque-error" role="status">
        <span>No tienes una compra en curso. Elige un vuelo para comenzar.</span>
        <RouterLink :to="rutas.inicio" class="enlace-subrayado">Buscar vuelos</RouterLink>
      </div>

      <template v-else-if="datos && primero && ultimo">
        <h1 class="flujo-titulo">Revisa tu vuelo antes de continuar</h1>

        <section class="panel-reserva vuelo" aria-label="Detalle del vuelo">
          <div class="trayecto">
            <svg class="icono-avion" viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
              <path d="M3 19h18M4.5 13.5l3 1.2 4-2.4-6.5-4 1.8-.8 8.2 2.6 3.6-2.1a1.6 1.6 0 0 1 1.6 2.8L9.4 17.6 4.5 15.5Z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" />
            </svg>
            <div class="extremo">
              <strong class="hora">{{ formatearHora(primero.salidaProgramada) }}</strong>
              <span class="lugar">
                {{ primero.origen }}<template v-if="ciudad(primero.origen)"> · {{ ciudad(primero.origen) }}</template>
              </span>
            </div>
            <div class="linea-reserva">
              <span>
                {{ formatearDuracion(minutosEntre(primero.salidaProgramada, ultimo.llegadaProgramada)) }} ·
                {{ escalas }}
              </span>
            </div>
            <div class="extremo derecha">
              <strong class="hora">{{ formatearHora(ultimo.llegadaProgramada) }}</strong>
              <span class="lugar">
                {{ ultimo.destino }}<template v-if="ciudad(ultimo.destino)"> · {{ ciudad(ultimo.destino) }}</template>
              </span>
            </div>
            <svg class="icono-avion" viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
              <path d="M3 19h18M5 9.5l1.5-.6 3 3.3 4.3 1-3.6-6 1.9.3 5.3 6.8 4 1a1.6 1.6 0 0 1-.8 3.1L6.6 14.2Z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" />
            </svg>
          </div>

          <div class="datos">
            <span>{{ formatearFechaLarga(primero.salidaProgramada) }}</span>
            <span v-if="vuelta[0]">Vuelta {{ formatearFechaLarga(vuelta[0].salidaProgramada) }}</span>
            <span>Vuelo {{ codigosVuelo }}</span>
            <span>{{ textoPasajeros(datos.cantidadPasajeros) }}</span>
            <strong class="tarifa-reserva">Tarifa {{ datos.pack }}</strong>
            <RouterLink :to="rutas.inicio" class="cambiar enlace-subrayado">Cambiar vuelo</RouterLink>
          </div>

          <ul v-if="reserva.catalogo" class="incluye">
            <li
              v-for="incluido in reserva.catalogo.incluidos"
              :key="incluido.tipo"
              class="etiqueta etiqueta-verde"
            >
              {{ etiquetaIncluido(incluido) }} incluido
            </li>
          </ul>
        </section>

        <h2 class="como">¿Cómo quieres continuar?</h2>

        <div class="opciones">
          <section v-if="sesion" class="opcion destacada">
            <h3>Continuar como {{ usuario?.nombres ?? sesion.nombre }}</h3>
            <p>Tus datos se completan solos y la reserva queda guardada en Mis Viajes.</p>
            <button type="button" class="boton-blanco" @click="continuar">Continuar</button>
          </section>
          <template v-else>
            <section class="opcion">
              <h3>Iniciar sesión</h3>
              <p>Tus datos se completan solos y la reserva queda guardada en Mis Viajes.</p>
              <button type="button" class="boton-borde" @click="iniciarSesion">Iniciar sesión</button>
            </section>
            <section class="opcion destacada">
              <h3>Continuar como invitado</h3>
              <p>No necesitas una cuenta. Verás tu código de reserva al confirmarse el pago.</p>
              <button type="button" class="boton-blanco" @click="continuar">Continuar como invitado</button>
            </section>
          </template>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.estado {
  margin-top: 2rem;
  color: var(--color-texto-suave);
}

.bloque-error {
  margin-top: 2rem;
  justify-content: space-between;
}

.vuelo {
  padding: 1.5rem 2rem;
}

.trayecto {
  display: grid;
  grid-template-columns: auto auto 1fr auto auto;
  align-items: center;
  gap: 1.25rem;
}

.extremo {
  display: grid;
}

.extremo.derecha {
  text-align: right;
}

.hora {
  font-size: var(--font-size-2xl);
  line-height: var(--line-height-tight);
}

.lugar {
  font-size: var(--font-size-xs);
  color: var(--color-texto-suave);
}

.linea-reserva {
  text-align: center;
  font-size: var(--font-size-xs);
  color: var(--color-texto-suave);
  border-bottom: 1.5px solid var(--bandu-azul);
  padding-bottom: 0.25rem;
  align-self: center;
}

.datos {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 1.5rem;
  margin-top: 1.25rem;
  padding-top: 1rem;
  border-top: 1px solid var(--color-borde);
  font-size: var(--font-size-xs);
}

.tarifa-reserva {
  color: var(--bandu-azul);
}

.cambiar {
  margin-left: auto;
}

.incluye {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  list-style: none;
  padding: 0;
  margin: 0.9rem 0 0;
}

.como {
  margin: 1.75rem 0 0.75rem;
  font-size: var(--font-size-base);
}

.opciones {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 1.25rem;
}

.opcion {
  background: var(--color-bg-surface);
  border-radius: var(--bandu-radio-panel);
  padding: 1.5rem;
  display: grid;
  gap: 0.5rem;
  align-content: start;
  justify-items: start;
}

.opcion h3,
.opcion p {
  margin: 0;
}

.opcion p {
  font-size: var(--font-size-xs);
  color: var(--color-texto-suave);
  margin-bottom: 0.6rem;
}

.opcion.destacada {
  background: var(--bandu-azul);
  color: var(--color-text-inverse);
}

.opcion.destacada p {
  color: var(--color-info-bg);
}

.boton-blanco {
  padding: 0.6rem 1.4rem;
  border: none;
  border-radius: 999px;
  background: var(--color-bg-surface);
  color: var(--bandu-azul);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  cursor: pointer;
}

.boton-blanco:hover {
  background: var(--bandu-azul-suave);
}

.boton-blanco:focus-visible {
  outline: 3px solid var(--color-text-inverse);
  outline-offset: 2px;
}

.icono-avion {
  color: var(--color-text-muted);
}

@media (max-width: 640px) {
  .icono-avion {
    display: none;
  }
  .trayecto {
    grid-template-columns: 1fr;
    gap: 0.5rem;
  }
  .extremo.derecha {
    text-align: left;
  }
}
</style>
