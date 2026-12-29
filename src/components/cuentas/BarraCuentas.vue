<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink } from 'vue-router'
import { usuarioActual } from '../../services/cuentas/inicioSesionService'
import { inicioSesion } from '../../services/cuentas/navegacionCuentas'
import BotonCerrarSesion from './BotonCerrarSesion.vue'

const aviso = ref<HTMLDialogElement>()
const menu = ref<HTMLDetailsElement>()

function cerrarMenu() {
  if (menu.value) menu.value.open = false
}

function alSalir(evento: FocusEvent) {
  if (!menu.value?.contains(evento.relatedTarget as Node | null)) cerrarMenu()
}
</script>

<template>
  <header class="barra-cuentas">
    <RouterLink class="marca" to="/" aria-label="BanduAirlines, inicio">
      <img src="../../assets/cuentas/bandu.png" alt="BanduAirlines">
    </RouterLink>
    <nav class="sitio" aria-label="Navegación principal">
      <RouterLink to="/">Comprar<br>Vuelos</RouterLink>
      <RouterLink to="/checkin">Check-in<br>Online</RouterLink>
      <RouterLink to="/tracking">Estado de<br>Vuelo</RouterLink>
      <RouterLink to="/checkin/reservas">Gestionar Mi<br>Reserva</RouterLink>
      <button type="button" @click="aviso?.showModal()">Servicios<br>Adicionales</button>
    </nav>
    <nav class="acciones" aria-label="Navegación de cuentas">
      <RouterLink v-if="usuarioActual" class="sesion" to="/cuentas/perfil">Mi cuenta</RouterLink>
      <RouterLink v-else class="sesion" :to="inicioSesion">Iniciar Sesión /<br>Registrarse</RouterLink>
      <RouterLink class="viajes" to="/checkin/reservas">
        <img src="../../assets/cuentas/despegue.svg" alt=""> Mis<br>Viajes
      </RouterLink>
      <details v-if="usuarioActual" ref="menu" @focusout="alSalir" @keydown.esc="cerrarMenu">
        <summary aria-label="Opciones de cuenta">
          <img src="../../assets/cuentas/perfil.svg" alt="">
        </summary>
        <div class="opciones">
          <RouterLink to="/cuentas/perfil" @click="cerrarMenu">Mi perfil</RouterLink>
          <BotonCerrarSesion />
        </div>
      </details>
      <RouterLink v-else to="/cuentas/registro" aria-label="Regístrate">
        <img src="../../assets/cuentas/perfil.svg" alt="">
      </RouterLink>
    </nav>
    <dialog ref="aviso" aria-labelledby="titulo-servicios">
      <h2 id="titulo-servicios">Servicios adicionales</h2>
      <p>Esta sección aún no está disponible.</p>
      <form method="dialog"><button>Cerrar</button></form>
    </dialog>
  </header>
</template>

<style scoped>
.barra-cuentas {
  --azul: var(--color-secondary);
  display: flex;
  align-items: center;
  gap: clamp(12px, 2vw, 34px);
  padding: 10px 1.45% 10px .45%;
  min-height: clamp(70px, 5.44vw, 94px);
  background: var(--color-bg-surface);
  font-family: var(--font-family-base);
  font-weight: var(--font-weight-medium);
  font-size: clamp(13px, 1.042vw, 18px);
  line-height: var(--line-height-tight);
  color: var(--color-text-primary);
}
img { display: block; }
.marca { margin-right: auto; }
.marca img { width: clamp(144px, 13.25vw, 229px); aspect-ratio: 229/65; object-fit: cover; }
nav, .viajes { display: flex; align-items: center; }
.sitio { width: min(41vw, 710px); justify-content: space-between; }
.sitio a.router-link-exact-active { color: var(--azul); font-weight: var(--font-weight-bold); }
a { text-decoration: none; color: inherit; }
button { color: inherit; border: 0; padding: 0; background: transparent; text-align: left; }
.sitio a:hover, .sitio button:hover, .opciones a:hover { color: var(--azul); text-decoration: underline; }
.acciones { gap: clamp(6px, .58vw, 10px); color: var(--azul); }
.sesion, .viajes { border-radius: 60px; padding: .72em 1.1em; }
.sesion { border: 1px solid var(--azul); padding-inline: 1.65em; }
.sesion:hover, .sesion[aria-current="page"] { background: var(--color-primary-soft); }
.viajes { gap: .55em; background: var(--azul); color: var(--color-text-inverse); }
.viajes:hover { background: var(--color-primary-active); }
details { position: relative; }
summary { list-style: none; cursor: pointer; }
summary::-webkit-details-marker { display: none; }
.opciones, dialog { background: var(--color-bg-surface); color: var(--azul); border-radius: 14px; border: 1px solid var(--color-border); box-shadow: var(--shadow-md); padding: 18px; }
.opciones { position: absolute; z-index: 10; right: 0; top: calc(100% + 8px); display: grid; gap: 16px; white-space: nowrap; }
dialog::backdrop { background: var(--color-bg-overlay); }
dialog button { text-decoration: underline; }
@media (max-width: 1100px) {
  .barra-cuentas { flex-wrap: wrap; padding: 10px 16px; gap: 10px; }
  .sitio { order: 3; width: 100%; justify-content: space-evenly; gap: 12px; flex-wrap: wrap; }
}
@media (max-width: 550px) {
  .barra-cuentas { justify-content: center; padding: 8px; }
  .marca { margin: 0; }
  .acciones { width: 100%; justify-content: center; gap: 12px; }
  .sesion, .viajes { padding: .55em .9em; }
  .sitio { font-size: var(--font-size-xs); gap: 8px 14px; padding: 6px 0; }
}
</style>
