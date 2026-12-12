<script setup lang="ts">
import logoBanduAirlines from '../assets/logo-banduairlines.png'

/**
 * Encabezado y barra de navegación dentro del módulo de Reportes
 * fieles al diseño de Figma mientras Integración implementa `core/`.
 */
withDefaults(
  defineProps<{
    activo?: string
  }>(),
  {
    activo: 'Reportes',
  },
)

const emit = defineEmits<{
  navegar: [seccion: string]
  perfil: []
}>()

const elementosMenu = [
  'Inicio',
  'Aeronaves',
  'Aeropuertos',
  'Rutas',
  'Viajes',
  'Vuelos',
  'Tarifas',
  'Equipaje',
  'Servicios',
  'Promociones',
  'Configuración',
  'Reportes',
]
</script>

<template>
  <header class="header-reportes">
    <div class="header-reportes__superior">
      <img
        :src="logoBanduAirlines"
        alt="BanduAirlines"
        class="header-reportes__logo"
      />

      <div class="header-reportes__usuario">
        <button
          type="button"
          class="header-reportes__rol"
          @click="emit('perfil')"
        >
          Administrador
        </button>
        <button
          type="button"
          class="header-reportes__avatar"
          aria-label="Menú de cuenta Administrador"
          @click="emit('perfil')"
        >
          <span class="header-reportes__avatar-circulo">
            <svg
              viewBox="0 0 24 24"
              class="header-reportes__avatar-icono"
              aria-hidden="true"
            >
              <circle cx="12" cy="8.5" r="3.5" fill="currentColor" />
              <path
                d="M6.5 17.5c0-2.8 2.5-4.5 5.5-4.5s5.5 1.7 5.5 4.5"
                fill="currentColor"
              />
            </svg>
          </span>
          <svg
            viewBox="0 0 12 12"
            class="header-reportes__avatar-flecha"
            aria-hidden="true"
          >
            <path
              d="M2.5 4.25 6 7.75l3.5-3.5"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
      </div>
    </div>

    <nav class="header-reportes__nav" aria-label="Navegación principal">
      <ul class="header-reportes__lista">
        <li
          v-for="item in elementosMenu"
          :key="item"
          class="header-reportes__item"
        >
          <button
            type="button"
            class="header-reportes__enlace"
            :class="{ 'header-reportes__enlace--activo': item === activo }"
            :aria-current="item === activo ? 'page' : undefined"
            @click="emit('navegar', item)"
          >
            {{ item }}
          </button>
        </li>
      </ul>
    </nav>
  </header>
</template>

<style scoped>
.header-reportes {
  width: 100%;
  background: #ffffff;
  border-bottom: 1px solid #eef0f4;
}

.header-reportes__superior {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  max-width: 1280px;
  margin: 0 auto;
  padding: 0.75rem 2rem 0.4rem;
  box-sizing: border-box;
}

.header-reportes__logo {
  height: 36px;
  width: auto;
  display: block;
  object-fit: contain;
}

.header-reportes__usuario {
  display: inline-flex;
  align-items: center;
  gap: 0.65rem;
}

.header-reportes__rol {
  height: 36px;
  padding: 0 2.25rem;
  border: 1px solid #00378a;
  border-radius: 9999px;
  background: #ffffff;
  color: #00378a;
  font-family: inherit;
  font-size: 0.85rem;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 150ms ease, color 150ms ease;
}

.header-reportes__rol:hover {
  background: #f0f5ff;
}

.header-reportes__avatar {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
}

.header-reportes__avatar-circulo {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 38px;
  border-radius: 9999px;
  background: #00378a;
  color: #ffffff;
}

.header-reportes__avatar-icono {
  width: 20px;
  height: 20px;
}

.header-reportes__avatar-flecha {
  position: absolute;
  left: -4px;
  bottom: 2px;
  width: 13px;
  height: 13px;
  color: #6b7280;
}

.header-reportes__nav {
  max-width: 1280px;
  margin: 0 auto;
  padding: 0.35rem 2rem 0;
  box-sizing: border-box;
  overflow-x: auto;
}

.header-reportes__lista {
  display: flex;
  align-items: center;
  gap: 1.5rem;
  list-style: none;
  margin: 0;
  padding: 0;
}

.header-reportes__item {
  flex-shrink: 0;
}

.header-reportes__enlace {
  position: relative;
  padding: 0.65rem 0.1rem;
  border: 0;
  border-bottom: 2px solid transparent;
  background: transparent;
  color: #6b7280;
  font-family: inherit;
  font-size: 0.8rem;
  font-weight: 400;
  cursor: pointer;
  white-space: nowrap;
  transition: color 150ms ease, border-color 150ms ease;
}

.header-reportes__enlace:hover {
  color: #005ce6;
}

.header-reportes__enlace--activo {
  color: #005ce6;
  font-weight: 500;
  border-bottom-color: #005ce6;
}

@media (max-width: 640px) {
  .header-reportes__superior,
  .header-reportes__nav {
    padding-inline: 1rem;
  }

  .header-reportes__rol {
    padding: 0 1.25rem;
  }
}
</style>
