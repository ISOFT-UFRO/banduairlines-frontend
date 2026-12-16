<script setup lang="ts">
import { useRouter } from 'vue-router'
import logoBanduAirlines from '../../assets/reportes/logo-banduairlines.png'

const props = withDefaults(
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

const router = useRouter()

const elementosMenu = [
  'Inicio',
  'Aeronaves',
  'Aeropuertos',
  'Rutas',
  'Viajes',
  'Vuelos',
  'Tracking',
  'Packs y tarifas',
  'Equipaje',
  'Servicios',
  'Promociones',
  'Configuración',
  'Reportes',
]

const rutasSeccion: Record<string, string> = {
  Inicio: 'admin-inicio',
  Aeronaves: 'admin-aeronaves',
  Aeropuertos: 'admin-aeropuertos',
  Rutas: 'admin-rutas',
  Viajes: 'admin-viajes',
  Vuelos: 'admin-vuelos',
  Tracking: 'tracking-operaciones',
  'Packs y tarifas': 'admin-packs',
  Equipaje: 'admin-equipaje',
  Servicios: 'admin-servicios',
  Promociones: 'admin-promociones',
  Configuración: 'admin-configuracion',
  Reportes: 'reportes',
}

function irInicio() {
  if (router.hasRoute('admin-inicio')) {
    void router.push({ name: 'admin-inicio' })
  } else {
    emit('navegar', 'Inicio')
  }
}

function manejarNavegacion(item: string) {
  if (item === props.activo) return
  const nombreRuta = rutasSeccion[item]
  if (nombreRuta && router.hasRoute(nombreRuta)) {
    void router.push({ name: nombreRuta })
    return
  }
  emit('navegar', item)
}
</script>

<template>
  <header class="header-reportes">
    <div class="header-reportes__superior">
      <button
        type="button"
        class="header-reportes__logo-btn"
        aria-label="BanduAirlines, inicio de Administración"
        @click="irInicio"
      >
        <img
          :src="logoBanduAirlines"
          alt="BanduAirlines"
          class="header-reportes__logo"
        />
      </button>

      <nav class="header-reportes__nav" aria-label="Administración">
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
              @click="manejarNavegacion(item)"
            >
              {{ item }}
            </button>
          </li>
        </ul>
      </nav>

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
        </button>
      </div>
    </div>
  </header>
</template>

<style scoped>
.header-reportes {
  position: sticky;
  top: 0;
  z-index: 40;
  width: 100%;
  background: #ffffff;
}

.header-reportes__superior {
  display: flex;
  align-items: center;
  gap: clamp(14px, 1.4vw, 32px);
  width: 100%;
  min-height: 76px;
  padding: 0.75rem clamp(20px, 2.8vw, 48px);
  box-sizing: border-box;
}

.header-reportes__logo-btn {
  flex: none;
  margin-right: auto;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
}

.header-reportes__logo {
  height: 36px;
  width: auto;
  display: block;
  object-fit: contain;
}

.header-reportes__nav {
  flex: 1 1 auto;
  min-width: 0;
  overflow-x: auto;
  scrollbar-width: thin;
}

.header-reportes__lista {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: clamp(10px, 0.9vw, 20px);
  list-style: none;
  margin: 0;
  padding: 0;
}

.header-reportes__item {
  flex: none;
}

.header-reportes__enlace {
  padding: 0.375rem 0;
  border: 0;
  background: transparent;
  color: #141922;
  font-family: inherit;
  font-size: clamp(12px, 0.86vw, 14px);
  font-weight: 500;
  line-height: 1.25;
  cursor: pointer;
  white-space: nowrap;
  transition: color 150ms ease;
}

.header-reportes__enlace:hover {
  color: #0644b7;
}

.header-reportes__enlace--activo {
  color: #0644b7;
  font-weight: 700;
}

.header-reportes__usuario {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 0.65rem;
}

.header-reportes__rol {
  height: 44px;
  padding: 0 1.45rem;
  border: 1px solid #1155c4;
  border-radius: 9999px;
  background: #ffffff;
  color: #00378a;
  font-family: inherit;
  font-size: 0.88rem;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 150ms ease, color 150ms ease;
}

.header-reportes__rol:hover {
  background: #f1f6ff;
}

.header-reportes__avatar {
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
  width: 38px;
  height: 38px;
  border-radius: 9999px;
  background: #00378a;
  color: #ffffff;
}

.header-reportes__avatar-icono {
  width: 20px;
  height: 20px;
}

@media (max-width: 1279px) {
  .header-reportes__superior {
    flex-wrap: wrap;
    row-gap: 0.25rem;
  }

  .header-reportes__nav {
    order: 3;
    width: 100%;
    padding-bottom: 0.35rem;
  }

  .header-reportes__lista {
    justify-content: flex-start;
  }
}

@media (max-width: 640px) {
  .header-reportes__superior {
    padding-inline: 1rem;
  }

  .header-reportes__rol {
    height: 38px;
    padding: 0 1rem;
    font-size: 0.82rem;
  }
}
</style>
