<script setup lang="ts">
import { ref } from 'vue'
import IconoBusqueda from './IconoBusqueda.vue'

const emit = defineEmits<{ volverAlBuscador: [] }>()
const secciones = ['Check-in Online', 'Estado de Vuelo', 'Gestionar Mi Reserva', 'Servicios Adicionales']
const menuAbierto = ref(false)
const botonMenu = ref<HTMLButtonElement>()
const aviso = ref<HTMLDialogElement>()
const seccionPendiente = ref('')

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
</script>

<template>
  <header class="cabecera">
    <div class="barra" @keydown.esc="cerrarMenu">
      <a href="#" class="inicio" aria-label="Inicio de BanduAirlines" @click="menuAbierto = false">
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
        <a href="#" aria-current="page" @click="volverAlBuscador">Comprar Vuelos</a>
        <button v-for="seccion in secciones" :key="seccion" type="button"
          aria-haspopup="dialog" @click="mostrarAviso(seccion)">
          {{ seccion }}
        </button>
      </nav>

      <div class="accesos">
        <div class="sesion">
          <button type="button" aria-haspopup="dialog" @click="mostrarAviso('Iniciar Sesión')">
            Iniciar Sesión
          </button>
          <span aria-hidden="true">/</span>
          <button type="button" aria-haspopup="dialog" @click="mostrarAviso('Registrarse')">
            Registrarse
          </button>
        </div>
        <button type="button" class="viajes" aria-haspopup="dialog" @click="mostrarAviso('Mis Viajes')">
          <IconoBusqueda nombre="origen" />
          Mis Viajes
        </button>
        <button type="button" class="perfil" aria-label="Mi cuenta" aria-haspopup="dialog"
          @click="mostrarAviso('Mi cuenta')">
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
.cabecera {
  --azul: #083e91;
  background: #fff;
  border-bottom: 1px solid #e6ebf4;
}

.barra {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: clamp(1.5rem, 2.6vw, 3rem);
  width: min(86rem, calc(100% - 5vw));
  min-height: 5.25rem;
  margin-inline: auto;
  color: #182d50;
  font-size: .9rem;
  font-weight: 600;
}

.inicio img {
  display: block;
  width: clamp(9rem, 12vw, 11.5rem);
  height: auto;
}

.barra button {
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
}

.barra .boton-menu { display: none; }
.barra svg { width: 1.25rem; height: 1.25rem; }

nav {
  display: flex;
  align-self: stretch;
  justify-content: space-evenly;
  gap: clamp(.875rem, 1.6vw, 1.75rem);
}

nav > * {
  position: relative;
  display: grid;
  align-items: center;
  line-height: 1.3;
  text-align: center;
  text-decoration: none;
  text-wrap: balance;
}

nav [aria-current], .barra nav button:hover { color: #1052c1; }
nav [aria-current] { font-weight: 750; }

nav [aria-current]::after {
  position: absolute;
  inset: auto 0 0;
  height: 3px;
  background: currentColor;
  border-radius: 3px 3px 0 0;
  content: '';
}

.accesos, .sesion, .barra .viajes, .barra .perfil {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: .625rem;
  white-space: nowrap;
}

.accesos { color: var(--azul); font-size: .86rem; }

.sesion {
  gap: .3rem;
  padding-inline: 1rem;
  border: 1px solid var(--azul);
  border-radius: 99px;
}

.sesion span { opacity: .6; }
.sesion button { min-height: 2.625rem; }
.sesion:hover { background: #f1f6ff; }
.sesion button:hover { text-decoration: underline; text-underline-offset: 3px; }

.barra .viajes, .barra .perfil {
  min-height: 2.75rem;
  border-radius: 99px;
  background: var(--azul);
  color: #fff;
}

.barra .viajes { gap: .5rem; padding-inline: 1.125rem; }
.barra .perfil { width: 2.75rem; }
.barra :is(.viajes, .perfil):hover { background: #1052c1; }

dialog {
  width: min(24rem, calc(100% - 2rem));
  padding: 1.5rem;
  border: 0;
  border-radius: 1rem;
  color: #142647;
}

dialog::backdrop { background: rgb(11 24 51 / .5); }
dialog h2 { margin: 0; font-size: 1.25rem; }
dialog p { color: #526482; line-height: 1.5; }
dialog form { text-align: right; }

@media (68rem < width <= 87rem) {
  .barra { gap: 1.5rem; }
  nav > * { max-width: 6.2rem; }
  .sesion { padding-inline: .875rem; }
  .barra .viajes { padding-inline: .875rem; }
}

@media (max-width: 68rem) {
  .barra {
    grid-template-columns: 1fr auto;
    gap: 0;
    padding-top: .875rem;
    min-height: auto;
  }
  .inicio { justify-self: start; }
  nav { grid-area: 2 / 1 / 3 / -1; justify-content: space-between; }
  nav > * { min-height: 3.5rem; }
}

@media (max-width: 45rem) {
  .barra {
    grid-template-columns: 1fr auto auto;
    padding-block: .625rem;
    column-gap: .5rem;
    width: calc(100% - 1.75rem);
  }

  .inicio img { width: clamp(7rem, 32vw, 9rem); }
  .barra .boton-menu {
    display: grid;
    place-items: center;
    grid-area: 1 / 3;
    width: 2.5rem;
    height: 2.5rem;
    border-radius: 50%;
    color: var(--azul);
  }
  .boton-menu[aria-expanded="true"] { background: #edf4ff; }
  .accesos { display: contents; }
  .barra .viajes { grid-area: 1 / 2; min-height: 2.5rem; padding-inline: .875rem; }
  .barra .perfil { grid-area: 3 / 3; width: 2.5rem; min-height: 2.5rem; }
  .sesion { grid-area: 3 / 1 / 4 / 3; }
  nav:not(.abierto), nav:not(.abierto) + .accesos :is(.sesion, .perfil) { display: none; }
  nav { flex-direction: column; gap: 0; margin-block: .625rem 1rem; }
  .barra nav > :is(a, button) {
    min-height: 2.875rem;
    border-bottom: 1px solid #e6ebf4;
    text-align: left;
  }
  nav [aria-current]::after { display: none; }
}
</style>
