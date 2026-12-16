<script setup lang="ts">
import IconoBusqueda from './IconoBusqueda.vue'

defineEmits<{ modificar: [] }>()
</script>

<template>
  <section class="it-vacio" role="status">
    <span class="it-vacio__icono" aria-hidden="true"><IconoBusqueda nombre="avion" /></span>
    <h2>No encontramos vuelos para esta búsqueda</h2>
    <p>No hay alternativas disponibles para la ruta y fecha ingresadas. Prueba con otras fechas, revisa el destino o intenta con un rango de días distinto.</p>
    <button type="button" class="it-boton" @click="$emit('modificar')">
      Modificar búsqueda <IconoBusqueda nombre="flecha" />
    </button>
  </section>
</template>

<style scoped>
.it-vacio { width: min(440px, 100%); margin: 56px auto; padding: 36px 32px; background: #fff; border: 1px solid #dfe7f3; border-radius: 12px; box-shadow: 0 1px 3px rgb(20 38 71 / .06); display: grid; justify-items: center; gap: 12px; text-align: center; }
.it-vacio__icono { display: grid; place-items: center; width: 52px; height: 52px; border-radius: 50%; background: #e4e9f2; color: #33415f; }
.it-vacio__icono svg { width: 24px; height: 24px; }
.it-vacio h2 { margin: 6px 0 0; font-size: 1.05rem; color: #142647; }
.it-vacio p { margin: 0; font-size: .8rem; color: #51607d; line-height: 1.5; }
.it-boton { display: inline-flex; align-items: center; gap: 8px; margin-top: 6px; min-height: 40px; padding: 0 20px; border: 0; border-radius: 8px; background: #1452cc; color: #fff; font-weight: 720; font-size: .85rem; }
.it-boton:hover { background: #0b43b0; }
.it-boton svg { width: 15px; height: 15px; }
</style>
