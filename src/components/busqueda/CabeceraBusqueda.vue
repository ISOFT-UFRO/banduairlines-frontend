<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { EVENTO_SESION_CAMBIADA, esAdministradorEnSesion } from '../../utils/busqueda/autenticacionAdmin'
import IconoBusqueda from './IconoBusqueda.vue'

const emit = defineEmits<{ volverAlBuscador: [] }>()
const router = useRouter()
// `ruta` vacía = sección sin pantalla todavía (muestra el aviso).
const secciones = [
  { texto: 'Check-in Online', ruta: '/checkin' },
  { texto: 'Estado de Vuelo', ruta: '/tracking' },
  { texto: 'Gestionar Mi Reserva', ruta: '/checkin/reservas' },
  { texto: 'Servicios Adicionales', ruta: '/cuentas/beneficios' },
]
const menuAbierto = ref(false)
const botonMenu = ref<HTMLButtonElement>()
const aviso = ref<HTMLDialogElement>()
const seccionPendiente = ref('')
const esAdministrador = ref(false)

function revisarSesion() {
  esAdministrador.value = esAdministradorEnSesion()
}

onMounted(() => {
  revisarSesion()
  window.addEventListener(EVENTO_SESION_CAMBIADA, revisarSesion)
  window.addEventListener('storage', revisarSesion)
})

onUnmounted(() => {
  window.removeEventListener(EVENTO_SESION_CAMBIADA, revisarSesion)
  window.removeEventListener('storage', revisarSesion)
})

function cerrarMenu() {
  if (!menuAbierto.value) return
  menuAbierto.value = false
  botonMenu.value?.focus()
}

function volverAlBuscador() {
  cerrarMenu()
  emit('volverAlBuscador')
}

function mostrarAviso(seccion: string) {
  seccionPendiente.value = seccion
  aviso.value?.showModal()
}

function ir(ruta: string, seccion: string) {
  cerrarMenu()
  if (ruta) router.push(ruta)
  else mostrarAviso(seccion)
}
</script>

<template>
  <header class="cabecera">
    <div class="barra" @keydown.esc="cerrarMenu">
      <a href="#" class="inicio" aria-label="Inicio de BanduAirlines" @click.prevent="volverAlBuscador">
        <img src="/busqueda/logo-banduairlines.png" alt="BanduAirlines" width="260" height="73" />
      </a>

      <button ref="botonMenu" class="boton-menu" type="button"
        :aria-expanded="menuAbierto" aria-controls="menu-principal"
        :aria-label="menuAbierto ? 'Cerrar menú' : 'Abrir menú'" @click="menuAbierto = !menuAbierto">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
          stroke-linecap="round" aria-hidden="true">
          <path :d="menuAbierto ? 'M6 6l12 12M18 6 6 18' : 'M3 5h18M3 12h18M3 19h18'" />
        </svg>
      </button>

      <nav id="menu-principal" aria-label="Navegación principal" :class="{ abierto: menuAbierto }">
        <a href="#" aria-current="page" @click.prevent="volverAlBuscador">Comprar Vuelos</a>
        <button v-for="seccion in secciones" :key="seccion.texto" type="button"
          @click="ir(seccion.ruta, seccion.texto)">
          {{ seccion.texto }}
        </button>
        <button v-if="esAdministrador" type="button"
          @click="ir('/busqueda/admin/vuelos/cabinas', 'Configurar cabinas')">
          Configurar cabinas
        </button>
      </nav>

      <div class="accesos">
        <div class="sesion">
          <button type="button" @click="ir('/cuentas/inicio-sesion', 'Iniciar Sesión')">
            Iniciar Sesión
          </button>
          <span aria-hidden="true">/</span>
          <button type="button" @click="ir('/cuentas/registro', 'Registrarse')">
            Registrarse
          </button>
        </div>
        <button type="button" class="viajes" @click="ir('/checkin/reservas', 'Mis Viajes')">
          <IconoBusqueda nombre="origen" />
          <span>Mis Viajes</span>
        </button>
        <button type="button" class="perfil" aria-label="Mi cuenta"
          @click="ir('/cuentas/perfil', 'Mi cuenta')">
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <circle cx="12" cy="8" r="4" />
            <path d="M4.5 20a7.5 6.5 0 0 1 15 0Z" />
          </svg>
        </button>
      </div>
    </div>

    <dialog ref="aviso" aria-labelledby="titulo-aviso">
      <h2 id="titulo-aviso">{{ seccionPendiente }}</h2>
      <p>Esta sección aún no está disponible en la versión local.</p>
      <form method="dialog">
        <button class="boton-primario" autofocus>Cerrar</button>
      </form>
    </dialog>
  </header>
</template>

<style scoped>
.barra {
  display: flex;
  align-items: center;
  gap: clamp(18px, 2.1vw, 40px);
  width: min(96%, 1680px);
  min-height: clamp(78px, 5.8vw, 96px);
  margin-inline: auto;
  font-size: clamp(13px, 1.1vw, 18px);
  font-weight: 500;
  color: #141922;
}

.inicio { margin-right: auto; }
.inicio img { display: block; width: clamp(142px, 11.6vw, 202px); height: auto; }
.barra button { padding: 0; border: 0; background: none; color: inherit; text-align: left; }
.barra .boton-menu { display: none; }
.barra svg { width: 1.3em; height: 1.3em; }

nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: clamp(12px, 2.4vw, 44px);
}

nav > * { max-width: 5.3em; line-height: 1.25; text-decoration: none; }
nav > :nth-child(2) { max-width: 4.6em; }
nav > :nth-child(4) { max-width: 6.6em; }
nav [aria-current], .barra nav button:hover { color: #0644b7; }
nav [aria-current] { font-weight: 750; }

.accesos, .barra .viajes, .barra .perfil {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: .55em;
}
.accesos { color: var(--marino); font-size: .96em; font-weight: 550; }
.sesion {
  display: grid;
  grid-template-columns: auto auto;
  align-content: center;
  justify-content: center;
  gap: 0 .26em;
  width: 12.5em;
  min-height: 4em;
  border: 1px solid #1155c4;
  border-radius: 99px;
  white-space: nowrap;
}
.sesion:hover { background: #f1f6ff; }
.sesion button:hover { text-decoration: underline; text-underline-offset: 3px; }
.barra .viajes, .barra .perfil {
  min-height: 4em;
  border-radius: 99px;
  background: var(--marino);
  color: #fff;
}
.barra .viajes { padding-inline: 1.1em; }
.viajes span { max-width: 3em; }
.barra .perfil { width: 2.35em; min-height: 2.35em; }
.barra :is(.viajes, .perfil):hover { background: #1052c1; }
dialog {
  width: min(24rem, calc(100% - 2rem));
  padding: 1.5rem;
  border: 0;
  border-radius: 1rem;
  color: var(--tinta);
}
dialog::backdrop { background: rgb(11 24 51 / .5); }
dialog h2 { margin: 0; font-size: 1.25rem; }
dialog p { color: var(--secundario); line-height: 1.5; }
dialog form { text-align: right; }

@media (max-width: 1110px) {
  .barra { gap: 14px; }
  nav { gap: 14px; }
  .sesion { width: 10.5em; }
  .barra .viajes { padding-inline: .9em; }
}
@media (max-width: 960px) {
  .barra { flex-wrap: wrap; padding-top: .875rem; width: 92%; }
  nav { order: 1; width: 100%; padding-block: .45rem .75rem; }
  nav > :is(a,button), .viajes span { max-width: none; }
  .sesion { display: flex; width: auto; padding-inline: 1.15em; align-items: center; }
  .sesion, .barra .viajes { min-height: 3.25em; }
}
@media (max-width: 720px) {
  .barra {
    display: grid;
    grid-template-columns: 1fr auto auto;
    padding-block: .625rem;
    gap: 0 .5rem;
    min-height: auto;
    width: calc(100% - 2rem);
    font-size: .875rem;
  }
  .inicio img { width: clamp(7rem, 32vw, 9rem); }
  .barra .boton-menu {
    display: grid;
    place-items: center;
    grid-area: 1 / 3;
    width: 2.5rem;
    height: 2.5rem;
    border-radius: 50%;
    color: var(--marino);
  }
  .boton-menu[aria-expanded="true"] { background: #edf4ff; }
  .accesos { display: contents; }
  .barra .viajes { grid-area: 1 / 2; min-height: 2.5rem; padding-inline: .875rem; }
  .barra .perfil { grid-area: 3 / 3; width: 2.5rem; min-height: 2.5rem; }
  .sesion { grid-area: 3 / 1 / 4 / 3; justify-content: center; }
  nav:not(.abierto), nav:not(.abierto) + .accesos :is(.sesion, .perfil) { display: none; }
  nav { grid-area: 2 / 1 / 3 / -1; flex-direction: column; align-items: stretch; gap: 0; }
  .barra nav > :is(a, button) {
    display: flex;
    align-items: center;
    min-height: 2.875rem;
    border-bottom: 1px solid var(--borde);
  }
}
</style>