<script setup lang="ts">
import logoOriginal from '../../assets/reportes/logo-banduairlines.png';
const props = defineProps<{ destinos?: Record<string, string>; logo?: string }>();
const secciones = ['Inicio', 'Aeronaves', 'Aeropuertos', 'Rutas', 'Viajes', 'Vuelos', 'Tarifas', 'Equipaje', 'Servicios', 'Promociones', 'Configuración', 'Reportes'];
</script>

<template>
  <header class="navbar">
    <div class="superior">
      <img :src="props.logo || logoOriginal" alt="BanduAirlines" class="logo" />
      <div class="perfil"><span class="rol">Administrador</span><span class="usuario" aria-label="Usuario administrador">♟</span></div>
    </div>
    <nav aria-label="Navegación administrativa">
      <template v-for="seccion in secciones" :key="seccion">
        <span v-if="seccion === 'Reportes'" class="activo" aria-current="page">{{ seccion }}</span>
        <a v-else-if="props.destinos?.[seccion]" :href="props.destinos[seccion]">{{ seccion }}</a>
        <span v-else aria-disabled="true">{{ seccion }}</span>
      </template>
    </nav>
  </header>
</template>

<style scoped>
.navbar { box-sizing: border-box; width: 100%; background: #fff; border-top: 2px solid #174c80; padding: 8px 28px 0; font-family: system-ui, sans-serif; color: #555; }
.superior { display: flex; justify-content: space-between; align-items: center; min-height: 52px; gap: 12px; }
.logo { width: 145px; height: auto; object-fit: contain; }
.perfil { display: flex; align-items: center; gap: 8px; }
.rol { border: 1px solid #174c80; color: #174c80; border-radius: 24px; padding: 7px 22px; font-size: 12px; }
.usuario { display: grid; place-items: center; border-radius: 50%; width: 30px; height: 30px; background: #003b80; color: white; }
nav { display: flex; flex-wrap: wrap; gap: 20px; padding: 12px 12px 8px; align-items: center; }
nav a, nav span { position: relative; color: #666; font-size: 11px; text-decoration: none; white-space: nowrap; }
nav .activo { color: #0064c8; }
.activo::after { content: ''; position: absolute; bottom: -6px; left: 20%; right: 20%; height: 1px; background: #0064c8; }
@media (max-width: 600px) { .navbar { padding-inline: 12px; } nav { gap: 12px; padding-inline: 0; } .rol { padding-inline: 10px; } }
</style>
