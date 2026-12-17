<script setup lang="ts">
import { RouterLink, useRoute, useRouter } from 'vue-router'
import iconoAdministrador from '../../assets/reportes/icono-administrador.svg'
import logoBanduAirlines from '../../assets/reportes/logo-banduairlines-topbar.png'
import { usuarioActual } from '../../services/cuentas/inicioSesionService'
import { esAdministradorEnSesion } from '../../utils/busqueda/autenticacionAdmin'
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

const route = useRoute()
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
  'Buscador',
]

const rutasSeccion: Record<string, string> = {
  Inicio: 'admin-inicio',
  Aeronaves: 'admin-aeronaves',
  Aeropuertos: 'admin-aeropuertos',
  Rutas: 'admin-rutas',
  Viajes: 'admin-viajes',
  Vuelos: 'admin-vuelos',
  Tracking: 'admin-tracking',
  'Packs y tarifas': 'admin-packs',
  Equipaje: 'admin-equipaje',
  Servicios: 'admin-servicios',
  Promociones: 'admin-promociones',
  Configuración: 'admin-configuracion',
  Reportes: 'reportes',
  Buscador: 'busqueda-vuelos',
}

function abrirPerfil() {
  const autenticado = usuarioActual.value?.rol === 'ADMINISTRADOR' || esAdministradorEnSesion()
  if (autenticado && router.hasRoute('cuentas-perfil')) {
    void router.push({ name: 'cuentas-perfil' })
    return
  }
  if (router.hasRoute('cuentas-inicio-sesion')) {
    void router.push({ name: 'cuentas-inicio-sesion', query: { redirect: route.fullPath } })
    return
  }
  emit('perfil')
}

function irInicio() {
  emit('navegar', 'Inicio')
}

function manejarNavegacion(item: string) {
  if (item === props.activo) return
  emit('navegar', item)
}
</script>

<template>
  <header class="header-reportes">
    <div class="header-reportes__superior">
      <RouterLink
        v-if="router.hasRoute('admin-inicio')"
        :to="{ name: 'admin-inicio' }"
        class="header-reportes__logo-btn"
        aria-label="BanduAirlines, inicio de Administración"
      >
        <img
          :src="logoBanduAirlines"
          alt="BanduAirlines"
          class="header-reportes__logo"
        />
      </RouterLink>
      <button
        v-else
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
        <template v-for="item in elementosMenu" :key="item">
          <RouterLink
            v-if="rutasSeccion[item] && router.hasRoute(rutasSeccion[item])"
            :to="{ name: rutasSeccion[item] }"
            class="header-reportes__enlace"
            :class="{ 'header-reportes__enlace--activo': item === activo }"
            :aria-current="item === activo ? 'page' : undefined"
          >
            {{ item }}
          </RouterLink>
          <button
            v-else
            type="button"
            class="header-reportes__enlace"
            :class="{ 'header-reportes__enlace--activo': item === activo }"
            :aria-current="item === activo ? 'page' : undefined"
            @click="manejarNavegacion(item)"
          >
            {{ item }}
          </button>
        </template>
      </nav>

      <div class="header-reportes__usuario">
        <button
          type="button"
          class="header-reportes__perfil-btn"
          aria-label="Menú de cuenta Administrador"
          @click="abrirPerfil"
        >
          <span class="header-reportes__rol">Administrador</span>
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
