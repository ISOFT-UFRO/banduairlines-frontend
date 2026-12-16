<script setup lang="ts">
import type { Component } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BarraCuentas from './BarraCuentas.vue'
import { destinoTrasAcceso, inicioSesion } from '../../services/cuentas/navegacionCuentas'
import { actualizarDatosSesion, usuarioActual, type UsuarioSesion } from '../../services/cuentas/inicioSesionService'

defineOptions({ inheritAttrs: false })
defineProps<{ vista: Component }>()
const router = useRouter()
const ruta = useRoute()

function actualizarPerfil(usuario: UsuarioSesion) {
  if (usuario.idUsuario !== usuarioActual.value?.idUsuario) return
  const { nombres, apellidos, correo } = usuario
  actualizarDatosSesion({ nombres, apellidos, correo })
}
</script>

<template>
  <div class="cuentas">
    <BarraCuentas />
    <component :is="vista" v-bind="$attrs"
      @crear-cuenta="router.push('/cuentas/registro')"
      @iniciar-sesion="router.replace(inicioSesion)"
      @sesion-iniciada="router.replace(destinoTrasAcceso(router, ruta.query.redirect))"
      @sesion-terminada="router.replace({ path: inicioSesion, state: { bajaCompletada: true } })"
      @perfil-actualizado="actualizarPerfil"
    />
  </div>
</template>

<style scoped>
.cuentas { min-height: 100dvh; background: #d9d9d9; }
</style>
