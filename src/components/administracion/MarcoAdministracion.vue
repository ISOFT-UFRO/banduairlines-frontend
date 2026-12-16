<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import DialogoAdministracion from './DialogoAdministracion.vue'
import { abrirCuentaAdministracion } from '../../services/administracion/api'
import logo from '../../assets/administracion/banduairlines.png'
import account from '../../assets/administracion/cuenta.svg'
import copyright from '../../assets/administracion/derechos-autor.svg'
import ufro from '../../assets/administracion/ufro.png'
import corner from '../../assets/administracion/esquina-pie.svg'
import '../../styles/administracion.css'

const navigation = [
  'Inicio', 'Aeronaves', 'Aeropuertos', 'Rutas', 'Viajes', 'Vuelos', 'Tracking', 'Packs y tarifas',
  'Equipaje', 'Servicios', 'Promociones', 'Configuración', 'Reportes',
]
const links: Record<string, string> = {
  Inicio: 'admin-inicio',
  Aeronaves: 'admin-aeronaves',
  Aeropuertos: 'admin-aeropuertos',
  Rutas: 'admin-rutas',
  Viajes: 'admin-viajes',
  Vuelos: 'admin-vuelos',
  // Pantalla de operaciones del módulo Tracking (src/modules/tracking/routes.ts, ruta /admin/tracking).
  Tracking: 'tracking-operaciones',
  'Configuración': 'admin-configuracion',
  'Packs y tarifas': 'admin-packs',
  Equipaje: 'admin-equipaje',
  Servicios: 'admin-servicios',
  Promociones: 'admin-promociones',
}

const route = useRoute()
const router = useRouter()
const pending = ref('')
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
        <template v-for="item in navigation" :key="item">
          <RouterLink v-if="links[item] && router.hasRoute(links[item])" :to="{ name: links[item] }" :class="{ selected: selected(links[item]) }">{{ item }}</RouterLink>
          <button v-else-if="!links[item] || item === 'Tracking'" type="button" @click="pending = item">{{ item }}</button>
        </template>
      </nav>
      <div class="admin-profile">
        <button type="button" class="admin-profile-trigger" @click="abrirCuentaAdministracion">
          <span class="admin-profile-label">Administrador</span><img :src="account" alt="">
        </button>
      </div>
    </header>

    <main class="admin-main">
      <RouterView v-slot="{ Component }">
        <component :is="Component" :key="route.path" v-on="route.path.startsWith('/administracion/configuracion') ? {} : { 'request-login': abrirCuentaAdministracion }" />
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

    <DialogoAdministracion :open="!!pending" :title="pending" @dismiss="pending = ''">
      <p v-if="pending === 'Tracking'">Las pantallas de Tracking pertenecen a su propio módulo y se abrirán desde aquí cuando esté conectado al router de la aplicación.</p>
      <p v-else>Esta sección estará disponible en una próxima entrega de Administración.</p>
      <div class="admin-actions"><button class="admin-button" autofocus @click="pending = ''">Cerrar</button></div>
    </DialogoAdministracion>

  </div>
</template>
