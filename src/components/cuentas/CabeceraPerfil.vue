<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { usuarioActual, type UsuarioSesion } from '../../services/cuentas/inicioSesionService'
import BotonCerrarSesion from './BotonCerrarSesion.vue'

const props = defineProps<{
  perfil?: UsuarioSesion
  nivelActual?: UsuarioSesion['nivel']
  puedeAdministrar?: boolean
}>()
const usuario = computed(() => props.perfil ?? usuarioActual.value)
const nivel = computed(() => props.nivelActual ?? usuario.value?.nivel)
const niveles = { BASICO: 'Básico', PLATA: 'Plata', ORO: 'Oro' }
</script>

<template>
  <header v-if="usuario" class="cabecera-perfil">
    <slot><h1>Mi cuenta</h1></slot>
    <p>{{ usuario.nombres }} {{ usuario.apellidos }}</p>
    <p v-if="nivel" class="nivel">Nivel actual: {{ niveles[nivel] }}</p>
    <nav aria-label="Secciones de mi cuenta">
      <div class="pestanas">
        <RouterLink to="/cuentas/perfil">Datos personales</RouterLink>
        <template v-if="usuario.rol === 'PASAJERO'">
          <RouterLink to="/cuentas/fidelizacion">Nivel y beneficios</RouterLink>
          <RouterLink to="/cuentas/historial-pagos">Historial de pagos</RouterLink>
        </template>
        <RouterLink v-if="puedeAdministrar" to="/cuentas/administradores">Administrar cuentas de administrador</RouterLink>
      </div>
      <div class="acciones">
        <RouterLink v-if="usuario.rol === 'PASAJERO'" to="/checkin/reservas">Mostrar reservas vigentes</RouterLink>
        <BotonCerrarSesion class="salir" />
      </div>
    </nav>
  </header>
</template>

<style scoped>
h1 { margin: 0; font-size: clamp(26px, 4vw, 40px); font-weight: var(--font-weight-bold); line-height: var(--line-height-tight); }
p { margin: 4px 0 0; }
.nivel { margin: 0; color: var(--color-primary); font-size: var(--font-size-sm); }
nav, .pestanas, .acciones { display: flex; flex-wrap: wrap; gap: 12px; }
nav { margin-top: 20px; }
.acciones { margin-left: auto; }
a, .salir {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  min-height: 40px;
  padding: 7px 14px;
  font: inherit;
  font-size: var(--font-size-sm);
  border: 1px solid var(--color-border-strong);
  border-radius: 8px;
  color: var(--color-secondary);
  background: var(--color-bg-surface);
  text-decoration: none;
  cursor: pointer;
}
.pestanas a { min-width: 174px; }
a:hover { background: var(--color-primary-soft); }
a[aria-current="page"] { background: var(--color-primary); color: var(--color-text-inverse); border-color: var(--color-primary); }
@media (max-width: 650px) {
  .pestanas, .acciones, a, .salir { width: 100%; }
}
</style>
