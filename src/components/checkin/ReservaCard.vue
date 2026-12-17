<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { EstadoCheckin, ReservaCheckin } from '../../services/checkin/reservasService'

// puedeRealizarCheckin / puedeModificar: false mientras la pantalla destino no esté registrada,
// para no mostrar botones que no llevan a ninguna parte.
const props = withDefaults(
  defineProps<{
    reserva: ReservaCheckin
    puedeRealizarCheckin?: boolean
    puedeModificar?: boolean
  }>(),
  {
    puedeRealizarCheckin: true,
    puedeModificar: true,
  },
)

const emit = defineEmits<{
  (e: 'realizar-checkin', reserva: ReservaCheckin): void //Fernando RF-06, lleva a "/checkin/checkin"
  (e: 'ver-tarjetas', reserva: ReservaCheckin): void //Tomas, Pantalla ver tarjetas de embarque
  (e: 'cancelar', reserva: ReservaCheckin): void //Gaspar, cancelar reserva RF-08
  (e: 'info', reserva: ReservaCheckin): void // Resumen de la reserva y ventana de check-in
  (e: 'modificar', reserva: ReservaCheckin): void //Menú de opciones: Modificar reserva, lleva a "/checkin/cambio/asiento"
}>()

// Menú de opciones
const menuAbierto = ref(false)
const menu = ref<HTMLElement | null>(null)

function cerrarMenuFuera(evento: MouseEvent) {
  if (menu.value && !menu.value.contains(evento.target as Node)) menuAbierto.value = false
}

function cerrarMenuEscape(evento: KeyboardEvent) {
  if (evento.key === 'Escape') menuAbierto.value = false
}

onMounted(() => {
  document.addEventListener('click', cerrarMenuFuera)
  document.addEventListener('keydown', cerrarMenuEscape)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', cerrarMenuFuera)
  document.removeEventListener('keydown', cerrarMenuEscape)
})

function modificarReserva() {
  menuAbierto.value = false
  emit('modificar', props.reserva)
}

interface Presentacion {
  chip: string
  checkin: string
  bannerTitulo: string
  bannerTexto: string
  bannerBoton: string | null
}

const PRESENTACION: Record<EstadoCheckin, Presentacion> = {
  DISPONIBLE: {
    chip: 'Check-in pendiente',
    checkin: 'No realizado',
    bannerTitulo: '¡Aún no has realizado el proceso de check-in!',
    bannerTexto: 'Hazlo antes de tu vuelo para obtener tus tarjetas de embarque.',
    bannerBoton: 'Realizar check-in',
  },
  REALIZADO: {
    chip: 'Check-in realizado',
    checkin: 'Realizado',
    bannerTitulo: '¡Check-in realizado!',
    bannerTexto: 'Tus tarjetas de embarque ya están disponibles.',
    bannerBoton: 'Ver tarjetas de embarque',
  },
  NO_DISPONIBLE: {
    chip: 'Check-in no disponible',
    checkin: 'No disponible',
    bannerTitulo: 'El check-in aún no está disponible',
    bannerTexto: 'Se habilita desde 48 horas hasta 1 hora antes de la salida de tu vuelo.',
    bannerBoton: null,
  },
}

const estado = computed(() => props.reserva.check_in)
const vista = computed(() => PRESENTACION[estado.value] ?? PRESENTACION.NO_DISPONIBLE)

const botonBanner = computed(() =>
  estado.value === 'DISPONIBLE' && !props.puedeRealizarCheckin ? null : vista.value.bannerBoton,
)

const fechaSalida = computed(() => props.reserva.fecha_salida.split('-').reverse().join('/'))

function accionBanner() {
  if (estado.value === 'DISPONIBLE') emit('realizar-checkin', props.reserva)
  else if (estado.value === 'REALIZADO') emit('ver-tarjetas', props.reserva)
}
</script>

<template>
  <article class="reserva" :class="`estado-${estado.toLowerCase()}`">
    <header class="cabecera">
      <div>
        <h2 class="reserva-destino">Destino: {{ reserva.pais_destino }}</h2>
        <p class="codigo">Código: <span>{{ reserva.codigo_pnr }}</span></p>
      </div>
      <div class="cabecera-acciones">
        <span class="chip"><span class="punto" aria-hidden="true"></span>{{ vista.chip }}</span>
        <button type="button" class="icono-boton" aria-label="Información de la reserva" @click="emit('info', reserva)">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 11v6M12 7.5v.01" stroke-linecap="round" />
          </svg>
        </button>
        <div v-if="puedeModificar" ref="menu" class="menu">
          <button
            type="button"
            class="icono-boton"
            aria-label="Más opciones"
            aria-haspopup="menu"
            :aria-expanded="menuAbierto"
            @click="menuAbierto = !menuAbierto"
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
              <circle cx="12" cy="6" r="1.4" />
              <circle cx="12" cy="12" r="1.4" />
              <circle cx="12" cy="18" r="1.4" />
            </svg>
          </button>
          <ul v-if="menuAbierto" class="menu-lista" role="menu">
            <li role="none">
              <button type="button" class="menu-item" role="menuitem" @click="modificarReserva">
                Modificar reserva
              </button>
            </li>
          </ul>
        </div>
      </div>
    </header>

    <div class="cuerpo">
      <div class="banner" role="status">
        <svg v-if="estado === 'REALIZADO'" class="banner-icono" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="m8 12.5 2.7 2.7L16.5 9.5" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        <svg v-else class="banner-icono" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v6M12 7.5v.01" stroke-linecap="round" />
        </svg>
        <div class="banner-texto">
          <p class="banner-titulo">{{ vista.bannerTitulo }}</p>
          <p>{{ vista.bannerTexto }}</p>
        </div>
        <button v-if="botonBanner" type="button" class="boton banner-boton" @click="accionBanner">
          {{ botonBanner }}
        </button>
      </div>

      <div class="paneles">
        <section class="reserva-panel">
          <h3 class="panel-titulo">Reserva</h3>
          <dl>
            <dt>Fecha de salida</dt>
            <dd>{{ fechaSalida }}</dd>
            <dt>Hora de salida</dt>
            <dd>{{ reserva.hora_salida }}</dd>
            <dt>Check-in</dt>
            <dd>{{ vista.checkin }}</dd>
          </dl>
          <button type="button" class="boton boton-contorno" @click="emit('ver-tarjetas', reserva)">
            Listar tarjetas de embarque
          </button>
        </section>

        <section class="reserva-panel">
          <h3 class="panel-titulo">Titular</h3>
          <dl>
            <dt>Nombres</dt>
            <dd>{{ reserva.nombres }}</dd>
            <dt>Apellidos</dt>
            <dd>{{ reserva.apellidos }}</dd>
            <dt>Correo electrónico</dt>
            <dd>{{ reserva.correo }}</dd>
          </dl>
        </section>
      </div>

      <section class="reserva-panel panel-cancelar">
        <div>
          <h3 class="cancelar-titulo">Cancelar reserva</h3>
          <p class="cancelar-texto">Puedes cancelar tu reserva</p>
        </div>
        <button type="button" class="boton boton-peligro" @click="emit('cancelar', reserva)">
          Cancelar reserva
        </button>
      </section>
    </div>
  </article>
</template>

<style scoped>
.reserva {
  --azul-oscuro: #0b2559;
  --azul: #005ae0;
  --gris-panel: #b7c9df;

  /* Colores que cambian según el estado del check-in */
  --cabecera: #b7c9df;
  --chip-fondo: #e3e3e3;
  --chip-punto: #8a8a8a;
  --banner-fondo: #e6e9ee;
  --banner-borde: #8a96a8;
  --banner-texto: #1a1a1a;
  --banner-icono: #5b6b82;

  overflow: hidden;
  background: #fff;
  border-radius: 8px;
  text-align: left;
  color: #1a1a1a;
}

.estado-disponible {
  --chip-fondo: #f7f3a4;
  --chip-punto: #c9b800;
  --banner-fondo: #aecbf5;
  --banner-borde: #005ae0;
  --banner-icono: #005ae0;
}

.estado-realizado {
  --cabecera: #b3cdf5;
  --chip-fondo: #bff5bf;
  --chip-punto: #1f9d2b;
  --banner-fondo: #bff5bf;
  --banner-borde: #1f9d2b;
  --banner-icono: #1f9d2b;
}

.cabecera {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 16px;
  background: var(--cabecera);
}

.reserva-destino {
  margin: 0;
  font-size: 17px;
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: normal;
  color: var(--azul-oscuro);
}

.codigo {
  margin: 2px 0 0;
  font-size: 9px;
  font-weight: 700;
  color: var(--azul);
}

.codigo span {
  margin-left: 3px;
}

.cabecera-acciones {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 8px;
}

.chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 8px;
  border-radius: 999px;
  background: var(--chip-fondo);
  font-size: 9px;
  color: #1a1a1a;
  white-space: nowrap;
}

.punto {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--chip-punto);
}

.icono-boton {
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  padding: 0;
  border: 1px solid var(--azul-oscuro);
  border-radius: 6px;
  background: #fff;
  color: var(--azul-oscuro);
  cursor: pointer;
}

.icono-boton:hover {
  background: #eef3fb;
}

.menu {
  position: relative;
}

.menu-lista {
  position: absolute;
  top: calc(100% + 4px);
  right: 0;
  z-index: 10;
  min-width: 150px;
  margin: 0;
  padding: 4px;
  border: 1px solid #e3e3e3;
  border-radius: 6px;
  background: #fff;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
  list-style: none;
}

.menu-item {
  width: 100%;
  padding: 6px 10px;
  border: 0;
  border-radius: 4px;
  background: none;
  font: inherit;
  font-size: 11px;
  text-align: left;
  color: #1a1a1a;
  cursor: pointer;
}

.menu-item:hover {
  background: #eef3fb;
}

.cuerpo {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px 14px 14px;
}

.banner {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border-left: 3px solid var(--banner-borde);
  border-radius: 4px;
  background: var(--banner-fondo);
  color: var(--banner-texto);
}

.banner-icono {
  flex-shrink: 0;
  color: var(--banner-icono);
}

.banner-texto {
  flex: 1;
  font-size: 10px;
  line-height: 1.35;
}

.banner-texto p {
  margin: 0;
}

.banner-titulo {
  font-size: 11px;
  font-weight: 700;
}

.paneles {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  align-items: start;
}

.reserva-panel {
  padding: 12px 14px;
  border: 1px solid #e3e3e3;
  border-left: 3px solid var(--gris-panel);
  border-radius: 4px;
}

.panel-titulo {
  margin: 0 0 8px;
  font-size: 15px;
  font-weight: 700;
  color: var(--azul-oscuro);
}

dl {
  margin: 0;
}

dt {
  font-size: 9px;
  font-weight: 700;
  color: var(--azul-oscuro);
}

dd {
  margin: 2px 0 8px;
  font-size: 11px;
}

.panel-cancelar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  border-left-color: #f4a6a6;
}

.cancelar-titulo {
  margin: 0;
  font-size: 11px;
  font-weight: 700;
}

.cancelar-texto {
  margin: 2px 0 0;
  font-size: 9px;
  color: #6b6b6b;
}

.boton {
  flex-shrink: 0;
  padding: 6px 12px;
  border: 1px solid transparent;
  border-radius: 5px;
  font: inherit;
  font-size: 11px;
  line-height: 1.2;
  cursor: pointer;
  transition: background 0.15s;
}

.boton:focus-visible,
.icono-boton:focus-visible,
.menu-item:focus-visible {
  outline: 2px solid var(--azul);
  outline-offset: 2px;
}

.estado-disponible .banner-boton {
  background: var(--azul);
  color: #fff;
}

.estado-disponible .banner-boton:hover {
  background: #0049b8;
}

.estado-realizado .banner-boton {
  border-color: #1f9d2b;
  background: #fff;
  color: #1f9d2b;
}

.estado-realizado .banner-boton:hover {
  background: #effcef;
}

.boton-contorno {
  border-color: var(--azul);
  background: #fff;
  color: var(--azul);
}

.boton-contorno:hover {
  background: #eef3fb;
}

.boton-peligro {
  border-color: #d32f2f;
  background: #fff;
  color: #d32f2f;
}

.boton-peligro:hover {
  background: #fdeeee;
}

@media (max-width: 640px) {
  .cabecera {
    flex-direction: column;
    align-items: flex-start;
  }

  .paneles {
    grid-template-columns: 1fr;
  }

  .banner,
  .panel-cancelar {
    flex-wrap: wrap;
  }
}
</style>
