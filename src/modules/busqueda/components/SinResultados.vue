<script setup lang="ts">
defineEmits<{ modificar: [] }>()
</script>

<template>
  <section class="sin-resultados" role="status">
    <h2>No encontramos vuelos para esta búsqueda</h2>
    <p>Prueba con otras fechas, otro origen o destino, o menos pasajeros.</p>
    <button type="button" class="boton-primario" @click="$emit('modificar')">Modificar búsqueda</button>
  </section>
</template>

<style scoped>
.sin-resultados { background: #fff; border: 1px solid #d8e0ef; border-radius: 14px; padding: 48px 24px; text-align: center; display: grid; gap: 12px; justify-items: center; }
.sin-resultados h2 { margin: 0; }
.sin-resultados p { margin: 0; color: #51607d; }
.boton-primario { border: 0; border-radius: 10px; background: #2b6de8; color: #fff; font-weight: 600; padding: 10px 18px; }
</style>
