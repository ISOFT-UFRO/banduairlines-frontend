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
  <span class="insignia" :class="`insignia--${tono}`"><slot /></span>
</template>

<style scoped>
.insignia {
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

.insignia--info {
  color: var(--color-primario);
  background: var(--color-info-suave);
}

.insignia--exito {
  color: var(--color-exito);
  background: var(--color-exito-suave);
}

.insignia--advertencia {
  color: var(--color-advertencia);
  background: var(--color-advertencia-suave);
}

.insignia--peligro {
  color: var(--color-peligro);
  background: var(--color-peligro-suave);
}
</style>
