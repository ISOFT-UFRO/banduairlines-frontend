<script lang="ts">
// El retorno sobrevive al marco, que se desmonta al abrir la pantalla de Cuentas.
let cancelarRetorno: (() => void) | undefined
</script>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import { abrirCuentaAdministracion, sesionAdministracion } from '../../services/administracion/api'
import logo from '../../assets/administracion/banduairlines.png'
import account from '../../assets/administracion/cuenta.svg'
import copyright from '../../assets/administracion/derechos-autor.svg'
import ufro from '../../assets/administracion/ufro.png'
import corner from '../../assets/administracion/esquina-pie.svg'
import '../../styles/administracion.css'

interface Enlace { texto: string, ruta: string, secundario?: boolean }
interface Entrada { texto: string, ruta?: string, enlaces?: Enlace[] }

const menu: Entrada[] = [
  { texto: 'Inicio', ruta: 'admin-inicio' },
  { texto: 'Catálogo', enlaces: [
    { texto: 'Aeronaves', ruta: 'admin-aeronaves' },
    { texto: 'Aeropuertos', ruta: 'admin-aeropuertos' },
    { texto: 'Rutas', ruta: 'admin-rutas' },
  ] },
  { texto: 'Operaciones', enlaces: [
    { texto: 'Viajes', ruta: 'admin-viajes' },
    { texto: 'Vuelos', ruta: 'admin-vuelos' },
    { texto: 'Tracking', ruta: 'admin-tracking' },
  ] },
  { texto: 'Tarifas', enlaces: [
    { texto: 'Packs y tarifas', ruta: 'admin-packs' },
    { texto: 'Equipaje', ruta: 'admin-equipaje' },
    { texto: 'Servicios', ruta: 'admin-servicios' },
    { texto: 'Promociones', ruta: 'admin-promociones' },
    { texto: 'Clases y tipos', ruta: 'admin-configuracion', secundario: true },
  ] },
  { texto: 'Reportes', ruta: 'reportes' },
  { texto: 'Buscador', ruta: 'busqueda-vuelos' },
]

const route = useRoute()
const router = useRouter()

// Solo se muestran las rutas registradas; un grupo sin rutas no aparece.
const entradas = computed(() => menu
  .map(entrada => entrada.enlaces ? { ...entrada, enlaces: entrada.enlaces.filter(enlace => router.hasRoute(enlace.ruta)) } : entrada)
  .filter(entrada => entrada.enlaces ? entrada.enlaces.length > 0 : router.hasRoute(entrada.ruta!)))

const menuAbierto = ref<string | null>(null)
const navegacion = ref<HTMLElement | null>(null)

function alternarMenu(texto: string) {
  menuAbierto.value = menuAbierto.value === texto ? null : texto
}

function cerrarMenu() {
  menuAbierto.value = null
}

function cerrarAlHacerClicFuera(evento: PointerEvent) {
  if (navegacion.value && !navegacion.value.contains(evento.target as Node)) cerrarMenu()
}

watch(() => route.fullPath, cerrarMenu)
onMounted(() => document.addEventListener('pointerdown', cerrarAlHacerClicFuera))
onBeforeUnmount(() => document.removeEventListener('pointerdown', cerrarAlHacerClicFuera))
const eventoIniciarSesion = 'banduairlines:iniciar-sesion'
const sinAccesoPropio = ['/administracion/configuracion', '/administracion/tracking', '/administracion/vuelos/cabinas']

function abrirCuenta() {
  const origin = route.fullPath
  abrirCuentaAdministracion(() => {
    if (sesionAdministracion.value && router.hasRoute('cuentas-perfil')) {
      void router.push({ name: 'cuentas-perfil' })
      return
    }
    if (!sesionAdministracion.value) volverAlIniciarSesion(origin)
    void router.push({ name: 'cuentas-inicio-sesion', query: { redirect: origin } })
  })
}

function volverAlIniciarSesion(origin: string) {
  cancelarRetorno?.()
  const stop = watch(sesionAdministracion, session => {
    if (!session) return
    stop()
    if (router.currentRoute.value.name === 'cuentas-inicio-sesion') void router.push(origin)
  })
  cancelarRetorno = stop
}

onMounted(() => window.addEventListener(eventoIniciarSesion, abrirCuenta))
onBeforeUnmount(() => window.removeEventListener(eventoIniciarSesion, abrirCuenta))

function selected(name: string) {
  if (name === 'admin-inicio' || !name.startsWith('admin-')) return route.name === name
  const section = name === 'admin-packs' ? 'tarifas' : name.slice('admin-'.length)
  return route.path.split('/')[2] === section
}

function grupoSeleccionado(enlaces: Enlace[]) {
  return enlaces.some(enlace => selected(enlace.ruta))
}
</script>

<template>
  <div class="admin-shell">
    <header class="admin-topbar">
      <RouterLink :to="{ name: 'busqueda-vuelos' }" class="admin-top-logo" aria-label="BanduAirlines, página principal">
        <img src="/busqueda/logo-banduairlines.png" alt="BanduAirlines" width="260" height="73">
      </RouterLink>
      <nav ref="navegacion" class="admin-nav" aria-label="Administración" @keydown.esc="cerrarMenu">
        <template v-for="entrada in entradas" :key="entrada.texto">
          <div v-if="entrada.enlaces" class="admin-nav-group">
            <button type="button" :class="{ selected: grupoSeleccionado(entrada.enlaces) }" :aria-expanded="menuAbierto === entrada.texto" @click="alternarMenu(entrada.texto)">
              {{ entrada.texto }} <span aria-hidden="true">{{ menuAbierto === entrada.texto ? '▴' : '▾' }}</span>
            </button>
            <Transition name="admin-dropdown">
              <div v-if="menuAbierto === entrada.texto" class="admin-dropdown">
                <RouterLink v-for="enlace in entrada.enlaces" :key="enlace.ruta" :to="{ name: enlace.ruta }" :class="{ selected: selected(enlace.ruta), 'admin-dropdown-secondary': enlace.secundario }">{{ enlace.texto }}</RouterLink>
              </div>
            </Transition>
          </div>
          <RouterLink v-else :to="{ name: entrada.ruta! }" :class="{ selected: selected(entrada.ruta!) }">{{ entrada.texto }}</RouterLink>
        </template>
      </nav>
      <div class="admin-profile">
        <button type="button" class="admin-profile-trigger" aria-label="Cuenta de administrador" @click="abrirCuenta">
          <img :src="account" alt="">
        </button>
      </div>
    </header>

    <main class="admin-main">
      <RouterView v-slot="{ Component }">
        <component :is="Component" :key="route.path" v-on="sinAccesoPropio.some(path => route.path.startsWith(path)) ? {} : { 'request-login': abrirCuenta }" />
      </RouterView>
    </main>

    <footer class="admin-footer">
      <div class="admin-footer-inner">
        <img class="admin-footer-logo" :src="logo" alt="BanduAirlines">
        <p><img :src="copyright" alt="©">2026 BanduAirlines Chile, Universidad de la Frontera, Temuco</p>
        <img class="admin-footer-ufro" :src="ufro" alt="Universidad de la Frontera">
      </div>
      <img class="admin-footer-corner" :src="corner" alt="">
    </footer>

  </div>
</template>
