<script setup lang="ts">
import type { Component } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import FooterGlobal from '../../core/FooterGlobal.vue'
import NavbarGlobal from '../../core/NavbarGlobal.vue'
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
    <NavbarGlobal />
    <div class="contenido">
      <component :is="vista" v-bind="$attrs"
        @crear-cuenta="router.push('/cuentas/registro')"
        @iniciar-sesion="router.replace(inicioSesion)"
        @sesion-iniciada="router.replace(destinoTrasAcceso(router, ruta.query.redirect))"
        @sesion-terminada="router.replace({ path: inicioSesion, state: { bajaCompletada: true } })"
        @perfil-actualizado="actualizarPerfil"
      />
    </div>
    <FooterGlobal />
  </div>
</template>

<style scoped>
.contenido { min-width: 0; }
.cuentas .contenido > :deep(*) { min-height: 0; }
.cuentas { display: grid; grid-template-rows: auto 1fr auto; min-height: 100dvh; background: var(--color-bg-muted); }
</style>
