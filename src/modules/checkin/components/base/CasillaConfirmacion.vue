<script setup lang="ts">
const marcada = defineModel<boolean>({ required: true })
</script>

<template>
  <label class="casilla">
    <input v-model="marcada" type="checkbox" class="casilla__control" />
    <span class="casilla__texto"><slot /></span>
  </label>
</template>

<style scoped>
.casilla {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  cursor: pointer;
}

.casilla__control {
  flex-shrink: 0;
  width: 18px;
  height: 18px;
  margin: 1px 0 0;
  accent-color: var(--color-primario);
  cursor: pointer;
}

.casilla__texto {
  color: var(--color-texto);
}
</style>
