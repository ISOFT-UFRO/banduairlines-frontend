<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onMounted, ref } from 'vue'
import { routeLocationKey, routerKey } from 'vue-router'

interface SesionCompartida {
  token: string
  rol: 'PASAJERO' | 'ADMINISTRADOR'
  nombre: string
}

const CLAVE_SESION = 'banduairlines.sesion'
const EVENTO_SESION_CAMBIADA = 'banduairlines:sesion-cambiada'

const emit = defineEmits<{ volverAlBuscador: [] }>()
const router = inject(routerKey, null)
const route = inject(routeLocationKey, null)

const secciones = [
  { texto: 'Check-in Online', ruta: '/checkin' },
  { texto: 'Estado de Vuelo', ruta: '/tracking' },
  { texto: 'Gestionar Mi Reserva', ruta: '/checkin/reservas' },
  { texto: 'Servicios Adicionales', ruta: '/cuentas/beneficios' },
]

const menuAbierto = ref(false)
const sesion = ref<SesionCompartida | null>(null)
const esAdministrador = computed(() => sesion.value?.rol === 'ADMINISTRADOR')

function leerSesion(): SesionCompartida | null {
  try {
    const crudo = sessionStorage.getItem(CLAVE_SESION)
    if (!crudo) return null
    const valor = JSON.parse(crudo) as Partial<SesionCompartida> | null
    if (
      valor &&
      typeof valor.token === 'string' &&
      valor.token.length > 0 &&
      (valor.rol === 'PASAJERO' || valor.rol === 'ADMINISTRADOR') &&
      typeof valor.nombre === 'string'
    ) {
      return valor as SesionCompartida
    }
    return null
  } catch {
    return null
  }
}

function sincronizarSesion() {
  sesion.value = leerSesion()
}

onMounted(() => {
  sincronizarSesion()
  window.addEventListener(EVENTO_SESION_CAMBIADA, sincronizarSesion)
  window.addEventListener('storage', sincronizarSesion)
})

onBeforeUnmount(() => {
  window.removeEventListener(EVENTO_SESION_CAMBIADA, sincronizarSesion)
  window.removeEventListener('storage', sincronizarSesion)
})

const rutaActual = computed(() => route?.path ?? '')

function esActiva(ruta: string): boolean {
  const actual = rutaActual.value
  if (ruta === '/') return actual === '/'
  if (ruta === '/checkin') return actual === '/checkin' || actual === '/checkin/formulario'
  return actual === ruta || actual.startsWith(ruta + '/')
}

function cerrarMenu() {
  menuAbierto.value = false
}

function volverAlBuscador() {
  cerrarMenu()
  emit('volverAlBuscador')
  if (router && rutaActual.value !== '/') {
    void router.push('/')
  }
}

function ir(ruta: string) {
  cerrarMenu()
  if (router) {
    void router.push(ruta)
  }
}
</script>

<template>
  <header class="cabecera-global">
    <div class="barra" @keydown.esc="cerrarMenu">
      <a href="/" class="inicio" aria-label="Inicio de BanduAirlines" @click.prevent="volverAlBuscador">
        <img src="/busqueda/logo-banduairlines.png" alt="BanduAirlines" width="260" height="73" />
      </a>

      <button
        class="boton-menu"
        type="button"
        :aria-expanded="menuAbierto"
        aria-controls="menu-principal-global"
        :aria-label="menuAbierto ? 'Cerrar menú' : 'Abrir menú'"
        @click="menuAbierto = !menuAbierto"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
          <path :d="menuAbierto ? 'M6 6l12 12M18 6 6 18' : 'M3 5h18M3 12h18M3 19h18'" />
        </svg>
      </button>

      <nav id="menu-principal-global" aria-label="Navegación principal" :class="{ abierto: menuAbierto }">
        <a href="/" :aria-current="esActiva('/') ? 'page' : undefined" @click.prevent="volverAlBuscador">
          Comprar Vuelos
        </a>
        <button
          v-for="seccion in secciones"
          :key="seccion.texto"
          type="button"
          :aria-current="esActiva(seccion.ruta) ? 'page' : undefined"
          @click="ir(seccion.ruta)"
        >
          {{ seccion.texto }}
        </button>
        <template v-if="esAdministrador">
          <button
            type="button"
            class="nav-admin"
            :aria-current="esActiva('/administracion') ? 'page' : undefined"
            @click="ir('/administracion')"
          >
            Administración
          </button>
          <button
            type="button"
            class="nav-cabinas"
            :aria-current="esActiva('/administracion/vuelos/cabinas') ? 'page' : undefined"
            @click="ir('/administracion/vuelos/cabinas')"
          >
            Configurar cabinas
          </button>
        </template>
      </nav>

      <div class="accesos">
        <div v-if="sesion" class="sesion sesion--unica">
          <button type="button" @click="ir('/cuentas/perfil')">Mi cuenta</button>
        </div>
        <div v-else class="sesion">
          <button type="button" @click="ir('/cuentas/inicio-sesion')">Iniciar Sesión</button>
          <span aria-hidden="true">/</span>
          <button type="button" @click="ir('/cuentas/registro')">Registrarse</button>
        </div>

        <button type="button" class="viajes" @click="ir('/checkin/reservas')">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.7"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M3 19h18M3 12l4 2 14-6a1.5 1.5 0 0 0-1.2-2.8l-5 2.2L9 4 7 5l3.3 4.3-3.6 1.6-2.3-1L3 12Z" />
          </svg>
          <span>Mis Viajes</span>
        </button>

        <button
          type="button"
          class="perfil"
          :aria-label="sesion ? 'Mi cuenta' : 'Iniciar sesión o registrarse'"
          @click="ir(sesion ? '/cuentas/perfil' : '/cuentas/inicio-sesion')"
        >
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <circle cx="12" cy="8" r="4" />
            <path d="M4.5 20a7.5 6.5 0 0 1 15 0Z" />
          </svg>
        </button>
      </div>
    </div>
  </header>
</template>

<style scoped>
.cabecera-global {
  background: var(--color-bg-surface);
  border-bottom: 1px solid var(--color-border);
}

.barra {
  display: flex;
  align-items: center;
  gap: clamp(18px, 2.1vw, 40px);
  width: min(96%, 1680px);
  min-height: clamp(78px, 5.8vw, 96px);
  margin-inline: auto;
  font-size: clamp(13px, 1.1vw, 18px);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-primary);
}

.inicio {
  margin-right: auto;
}

.inicio img {
  display: block;
  width: clamp(142px, 11.6vw, 202px);
  height: auto;
}

.barra button {
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  text-align: left;
  font: inherit;
}

.barra .boton-menu {
  display: none;
}

.barra svg {
  width: 1.3em;
  height: 1.3em;
  flex-shrink: 0;
}

nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: clamp(12px, 2.4vw, 44px);
}

nav > * {
  max-width: 5.3em;
  line-height: var(--line-height-tight);
  text-decoration: none;
}

nav > :nth-child(2) {
  max-width: 4.6em;
}

nav > :nth-child(4) {
  max-width: 6.6em;
}

nav > .nav-admin {
  max-width: none;
  white-space: nowrap;
}

nav > .nav-cabinas {
  max-width: 6em;
}

nav [aria-current],
.barra nav button:hover,
.barra nav a:hover {
  color: var(--color-primary);
}

nav [aria-current] {
  font-weight: var(--font-weight-bold);
}

.accesos,
.barra .viajes,
.barra .perfil {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: .55em;
}

.accesos {
  color: var(--color-secondary);
  font-size: .96em;
  font-weight: var(--font-weight-semibold);
}

.sesion {
  display: grid;
  grid-template-columns: auto auto;
  align-content: center;
  justify-content: center;
  gap: 0 .26em;
  width: 12.5em;
  min-height: 4em;
  border: 1px solid var(--color-primary);
  border-radius: 99px;
  white-space: nowrap;
}

.sesion--unica {
  grid-template-columns: auto;
  width: auto;
  padding-inline: 1.4em;
}

.sesion:hover {
  background: var(--color-primary-soft);
}

.sesion button:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}

.barra .viajes,
.barra .perfil {
  min-height: 4em;
  border-radius: 99px;
  background: var(--color-secondary);
  color: var(--color-text-inverse);
}

.barra .viajes {
  padding-inline: 1.1em;
}

.viajes span {
  max-width: 3em;
}

.barra .perfil {
  width: 2.35em;
  min-height: 2.35em;
}

.barra :is(.viajes, .perfil):hover {
  background: var(--color-primary-hover);
}

@media (max-width: 1110px) {
  .barra {
    gap: 14px;
  }
  nav {
    gap: 14px;
  }
  .sesion {
    width: 10.5em;
  }
  .sesion--unica {
    width: auto;
  }
  .barra .viajes {
    padding-inline: .9em;
  }
}

@media (max-width: 960px) {
  .barra {
    flex-wrap: wrap;
    padding-top: .875rem;
    width: 92%;
  }
  nav {
    order: 1;
    width: 100%;
    padding-block: .45rem .75rem;
  }
  nav > :is(a, button),
  .viajes span {
    max-width: none;
  }
  .sesion {
    display: flex;
    width: auto;
    padding-inline: 1.15em;
    align-items: center;
  }
  .sesion,
  .barra .viajes {
    min-height: 3.25em;
  }
}

@media (max-width: 720px) {
  .barra {
    display: grid;
    grid-template-columns: 1fr auto auto;
    padding-block: .625rem;
    gap: 0 .5rem;
    min-height: auto;
    width: calc(100% - 2rem);
    font-size: var(--font-size-sm);
  }
  .inicio img {
    width: clamp(7rem, 32vw, 9rem);
  }
  .barra .boton-menu {
    display: grid;
    place-items: center;
    grid-area: 1 / 3;
    width: 2.5rem;
    height: 2.5rem;
    border-radius: 50%;
    color: var(--color-secondary);
  }
  .boton-menu[aria-expanded='true'] {
    background: var(--color-info-bg);
  }
  .accesos {
    display: contents;
  }
  .barra .viajes {
    grid-area: 1 / 2;
    min-height: 2.5rem;
    padding-inline: .875rem;
  }
  .barra .perfil {
    grid-area: 3 / 3;
    width: 2.5rem;
    min-height: 2.5rem;
  }
  .sesion {
    grid-area: 3 / 1 / 4 / 3;
    justify-content: center;
  }
  nav:not(.abierto),
  nav:not(.abierto) + .accesos :is(.sesion, .perfil) {
    display: none;
  }
  nav {
    grid-area: 2 / 1 / 3 / -1;
    flex-direction: column;
    align-items: stretch;
    gap: 0;
  }
  .barra nav > :is(a, button) {
    display: flex;
    align-items: center;
    min-height: 2.875rem;
    border-bottom: 1px solid var(--color-border);
  }
}
</style>
