<script lang="ts">
// El retorno sobrevive al marco, que se desmonta al abrir la pantalla de Cuentas.
let cancelarRetorno: (() => void) | undefined
</script>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, watch } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import { abrirCuentaAdministracion, sesionAdministracion } from '../../services/administracion/api'
import logo from '../../assets/administracion/banduairlines.png'
import account from '../../assets/administracion/cuenta.svg'
import copyright from '../../assets/administracion/derechos-autor.svg'
import ufro from '../../assets/administracion/ufro.png'
import corner from '../../assets/administracion/esquina-pie.svg'
import '../../styles/administracion.css'

const links = {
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
  'Configuración': 'admin-configuracion',
  Reportes: 'reportes',
  Buscador: 'busqueda-vuelos',
}

const route = useRoute()
const router = useRouter()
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
</script>

<template>
  <div class="admin-shell">
    <header class="admin-topbar">
      <RouterLink :to="{ name: 'admin-inicio' }" class="admin-top-logo" aria-label="BanduAirlines, inicio de Administración">
        <img :src="logo" alt="BanduAirlines">
      </RouterLink>
      <nav class="admin-nav" aria-label="Administración">
        <template v-for="(name, item) in links" :key="item">
          <RouterLink v-if="router.hasRoute(name)" :to="{ name }" :class="{ selected: selected(name) }">{{ item }}</RouterLink>
        </template>
      </nav>
      <div class="admin-profile">
        <button type="button" class="admin-profile-trigger" @click="abrirCuenta">
          <span class="admin-profile-label">Administrador</span><img :src="account" alt="">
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
