<script setup lang="ts">
import { computed, inject } from 'vue'
import { RouterLink, routeLocationKey, routerKey } from 'vue-router'
import { MODO_FUENTE } from '../../api/fuente'
import { usarSesion } from '../../composables/tracking/sesion'
import { aplicarSesionMock, CUENTAS_MOCK } from '../../data/tracking/cuentasMock'
import type { Rol } from '../../types/tracking/tracking'
import NavbarGlobal from '../../core/NavbarGlobal.vue'

const router = inject(routerKey, null)
const route = inject(routeLocationKey, null)
const tieneRouter = router !== null
const esMock = MODO_FUENTE === 'mock'
const sesion = usarSesion()

const esAdmin = computed(() => sesion.value?.rol === 'ADMINISTRADOR')
const rolActivo = computed<Rol | null>(() => sesion.value?.rol ?? null)
const rutaActual = computed(() => route?.path ?? '')

function seleccionarCuenta(rol: Rol | null) {
  aplicarSesionMock(rol)
}
</script>

<template>
  <div v-if="tieneRouter" class="cabecera-tracking">
    <NavbarGlobal />

    <div v-if="esAdmin || esMock" class="cabecera-tracking__barra">
      <div class="cabecera-tracking__barra-interior">
        <div v-if="esAdmin" class="cabecera-tracking__admin">
          <RouterLink to="/administracion" class="cabecera-tracking__volver">← Volver a Administración</RouterLink>
          <nav class="cabecera-tracking__subnav" aria-label="Navegación de seguimiento">
            <RouterLink
              to="/tracking"
              class="cabecera-tracking__subenlace"
              :class="{ 'cabecera-tracking__subenlace--activo': rutaActual.startsWith('/tracking') }"
            >
              Estado de vuelo
            </RouterLink>
            <RouterLink
              to="/admin/tracking"
              class="cabecera-tracking__subenlace"
              :class="{ 'cabecera-tracking__subenlace--activo': rutaActual.startsWith('/admin/tracking') }"
            >
              Operaciones
            </RouterLink>
          </nav>
        </div>

        <div v-if="esMock" class="cabecera-tracking__demo" role="group" aria-label="Selector de cuenta de prueba">
          <span class="cabecera-tracking__etiqueta">Cuenta demo:</span>
          <button
            type="button"
            class="cabecera-tracking__chip"
            :class="{ 'cabecera-tracking__chip--activo': rolActivo === null }"
            @click="seleccionarCuenta(null)"
          >
            Sin sesión
          </button>
          <button
            v-for="cuenta in CUENTAS_MOCK"
            :key="cuenta.id"
            type="button"
            class="cabecera-tracking__chip"
            :class="{ 'cabecera-tracking__chip--activo': rolActivo === cuenta.sesion.rol }"
            :title="cuenta.correo"
            @click="seleccionarCuenta(cuenta.sesion.rol)"
          >
            {{ cuenta.etiqueta }} ({{ cuenta.sesion.nombre }})
          </button>
        </div>
        <span v-else-if="esAdmin" class="cabecera-tracking__usuario">{{ sesion?.nombre }} (Administrador)</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.cabecera-tracking {
  background: var(--color-bg-surface);
  border-bottom: 1px solid var(--color-border);
}
.cabecera-tracking__barra {
  background: var(--color-primary-soft);
  border-top: 1px solid var(--color-border);
}
.cabecera-tracking__barra-interior {
  width: min(1120px, calc(100% - 2rem));
  margin: 0 auto;
  padding: 0.55rem 0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.6rem 1.25rem;
  font-size: var(--font-size-sm);
}
.cabecera-tracking__admin {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 1rem;
}
.cabecera-tracking__volver {
  color: var(--color-secondary);
  font-weight: var(--font-weight-semibold);
  text-decoration: none;
}
.cabecera-tracking__volver:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}
.cabecera-tracking__subnav {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}
.cabecera-tracking__subenlace {
  color: var(--color-text-secondary);
  text-decoration: none;
  padding: 0.25rem 0.65rem;
  border-radius: 99px;
  font-weight: var(--font-weight-medium);
}
.cabecera-tracking__subenlace:hover {
  background: var(--color-info-bg);
  color: var(--color-secondary);
}
.cabecera-tracking__subenlace--activo {
  background: var(--color-secondary);
  color: var(--color-text-inverse);
  font-weight: var(--font-weight-semibold);
}
.cabecera-tracking__demo {
  margin-left: auto;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
}
.cabecera-tracking__etiqueta {
  color: var(--color-text-secondary);
  font-weight: var(--font-weight-semibold);
  font-size: var(--font-size-xs);
}
.cabecera-tracking__chip {
  padding: 0.25rem 0.7rem;
  border-radius: 99px;
  border: 1px solid var(--color-border-strong);
  background: var(--color-bg-surface);
  color: var(--color-text-primary);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-medium);
  cursor: pointer;
}
.cabecera-tracking__chip:hover {
  border-color: var(--color-primary);
  color: var(--color-secondary);
}
.cabecera-tracking__chip--activo {
  background: var(--color-primary);
  border-color: var(--color-primary);
  color: var(--color-text-inverse);
  font-weight: var(--font-weight-semibold);
}
.cabecera-tracking__usuario {
  margin-left: auto;
  color: var(--color-text-secondary);
  font-size: var(--font-size-sm);
}
</style>
