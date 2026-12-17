<script setup lang="ts">
withDefaults(
  defineProps<{
    tono?: 'neutro' | 'info' | 'exito' | 'advertencia' | 'peligro'
  }>(),
  {
    tono: 'neutro',
  },
)
</script>

<template>
  <span class="insignia-estado" :class="`insignia-estado--${tono}`"><slot /></span>
</template>

<style scoped>
.insignia-estado {
  display: inline-flex;
  align-items: center;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  line-height: 17px;
  white-space: nowrap;
  color: var(--color-texto-secundario);
  background: var(--color-neutro-suave);
}

.insignia-estado--info {
  color: var(--color-primario);
  background: var(--color-info-suave);
}

.insignia-estado--exito {
  color: var(--color-exito);
  background: var(--color-exito-suave);
}

.insignia-estado--advertencia {
  color: var(--color-advertencia);
  background: var(--color-advertencia-suave);
}

.insignia-estado--peligro {
  color: var(--color-peligro);
  background: var(--color-peligro-suave);
}
</style>
