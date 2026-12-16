<script setup lang="ts">
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { cerrarSesion, cerrandoSesion, usuarioActual } from '../../services/cuentas/inicioSesionService'
import { inicioSesion } from '../../services/cuentas/navegacionCuentas'

const ruta = useRoute()
const router = useRouter()

async function salir() {
  try {
    await cerrarSesion()
  } catch {
    // El servicio limpia la sesión local y deja el aviso para el formulario de acceso.
  }
  await router.replace(inicioSesion)
}
</script>

<template>
  <header class="barra-cuentas">
    <RouterLink class="marca" to="/" aria-label="BanduAirlines, inicio">
      <span aria-hidden="true">✈</span>BANDUAIRLINES
    </RouterLink>
    <nav class="sitio" aria-label="Navegación principal">
      <RouterLink to="/">Comprar vuelos</RouterLink>
      <RouterLink to="/checkin">Check-in online</RouterLink>
      <RouterLink to="/tracking">Estado de vuelo</RouterLink>
    </nav>
    <nav aria-label="Navegación de cuentas">
      <RouterLink v-if="usuarioActual" class="sesion" to="/cuentas/perfil">Mi cuenta</RouterLink>
      <template v-else>
        <RouterLink :to="inicioSesion">Iniciar sesión</RouterLink>
        <RouterLink to="/cuentas/registro">Regístrate</RouterLink>
      </template>
      <RouterLink class="viajes" to="/checkin/reservas">Mis viajes</RouterLink>
      <button v-if="usuarioActual && ruta.path !== inicioSesion" type="button"
        :disabled="cerrandoSesion" @click="salir">
        {{ cerrandoSesion ? 'Cerrando…' : 'Cerrar sesión' }}
      </button>
    </nav>
  </header>
</template>

<style scoped>
:global(body:has(.barra-cuentas)) { background: #d9d9d9; }
:global(#app:has(.barra-cuentas)) { width: 100%; max-width: none; border: 0; }
.barra-cuentas, nav, a { display: flex; align-items: center; justify-content: center; }
.barra-cuentas, nav { flex-wrap: wrap; gap: 4px 12px; }
.barra-cuentas {
  justify-content: space-between;
  min-height: 76px;
  padding: 10px clamp(12px, 3vw, 54px);
  background: white;
  border-bottom: 1px solid #d6deea;
  font: 500 14px/1.2 Inter, 'Segoe UI', sans-serif;
  color: #092e71;
}
.marca { font-weight: 800; font-style: italic; letter-spacing: -.04em; gap: 6px; }
.marca span { font-size: 25px; transform: rotate(-20deg); }
a, button {
  min-height: 42px;
  padding: 0 10px;
  border-radius: 24px;
  text-decoration: none;
  background: white;
  color: inherit;
  border: 1px solid transparent;
}
.sesion, button { border-color: #153e7a; padding: 0 16px; }
.viajes { background: #064694; color: white; padding: 0 18px; }
nav a:hover, button:hover, [aria-current="page"] { background: #eaf2ff; color: #064694; }
@media (max-width: 1150px) {
  .sitio { order: 3; width: 100%; }
}
@media (max-width: 660px) {
  .barra-cuentas { justify-content: center; font-size: 13px; }
  nav { width: 100%; gap: 4px; }
  nav a, button { padding: 0 6px; }
}
</style>
