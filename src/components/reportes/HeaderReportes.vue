<script setup lang="ts">
import { useRouter } from 'vue-router'
import iconoAdministrador from '../../assets/reportes/icono-administrador.svg'
import logoBanduAirlines from '../../assets/reportes/logo-banduairlines.png'
import '../../styles/reportes.css'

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
          <img
            :src="iconoAdministrador"
            alt=""
            class="header-reportes__avatar-icono"
          />
        </button>
      </div>
    </div>
  </header>
</template>
