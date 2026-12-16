<script setup lang="ts">
import { usuarioActual } from '../../services/cuentas/inicioSesionService'
import { navegarCuentas } from '../../services/cuentas/navegacionCuentas'
import navegacionOtrosModulos from '../../assets/cuentas/navegacion-otros-modulos.svg'
import imagenMisViajes from '../../assets/cuentas/mis-viajes.svg'
const rutaActual = window.location.pathname
</script>

<template>
  <header class="barra-cuentas">
    <a class="marca" href="/cuentas/inicio-sesion" @click.prevent="navegarCuentas('/cuentas/inicio-sesion')"><span class="avion" aria-hidden="true">✈</span>BANDUAIRLINES</a>
    <img class="secciones-sitio" :src="navegacionOtrosModulos" alt="" aria-hidden="true" />
    <nav aria-label="Navegación de cuentas">
      <a v-if="usuarioActual" class="sesion" href="/cuentas/perfil" :aria-current="rutaActual === '/cuentas/perfil' ? 'page' : undefined" @click.prevent="navegarCuentas('/cuentas/perfil')">Mi cuenta</a>
      <a v-else class="sesion" href="/cuentas/inicio-sesion" :aria-current="rutaActual === '/cuentas/inicio-sesion' ? 'page' : undefined" @click.prevent="navegarCuentas('/cuentas/inicio-sesion')">Inicia sesión /<br /> Regístrate</a>
      <img class="viajes" :src="imagenMisViajes" alt="" aria-hidden="true" />
      <a v-if="usuarioActual" class="perfil" href="/cuentas/perfil" aria-label="Ir a mi perfil" @click.prevent="navegarCuentas('/cuentas/perfil')">●</a>
    </nav>
  </header>
</template>

<style scoped>
:global(body:has(.barra-cuentas)) { background: #d9d9d9; }
:global(#app:has(.barra-cuentas)) { width: 100%; max-width: none; border: 0; }
.barra-cuentas { box-sizing: border-box; width: 100%; min-height: 76px; display: flex; align-items: center; justify-content: space-between; gap: 20px; padding: 10px clamp(18px, 3vw, 54px); background: #fff; border-bottom: 1px solid #d6deea; text-align: left; font: 500 14px/1.2 Inter, 'Segoe UI', sans-serif; color: #0a2148; }
.marca { display: inline-flex; align-items: center; gap: 5px; min-height: 44px; flex: none; font-size: 13px; font-style: italic; font-weight: 800; letter-spacing: -.04em; color: #092e71; text-decoration: none; }
.avion { font-size: 25px; line-height: 1; transform: rotate(-20deg); }
.secciones-sitio { display: block; width: min(545px, 48vw); height: 44px; object-fit: contain; }
nav { display: flex; align-items: center; gap: 8px; flex: none; }
nav a { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; color: #092e71; text-decoration: none; }
.sesion { min-width: 132px; padding: 0 14px; border: 1px solid #153e7a; border-radius: 25px; text-align: center; font-size: 13px; }
.viajes { width: 110px; height: 44px; }
.perfil { width: 42px; border-radius: 50%; background: #064694; color: white; font-size: 16px; }
nav a:hover, nav a[aria-current='page'] { background: #eaf2ff; color: #064694; }
a:focus-visible { outline: 2px solid #005be7; outline-offset: 3px; }
@media (max-width: 1100px) { .secciones-sitio { display: none; } }
@media (max-width: 600px) { .barra-cuentas { gap: 4px 12px; padding: 10px 16px; } .viajes { display: none; } .sesion { min-width: 0; padding: 0 10px; } }
</style>
