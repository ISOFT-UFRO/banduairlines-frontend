<script setup lang="ts">
withDefaults(
  defineProps<{
    tono?: 'info' | 'exito' | 'advertencia' | 'peligro'
    titulo: string
  }>(),
  {
    tono: 'info',
  },
)
</script>

<template>
  <div class="alerta" :class="`alerta--${tono}`">
    <span class="alerta__punto" aria-hidden="true" />
    <div class="alerta__texto">
      <p class="alerta__titulo">{{ titulo }}</p>
      <div v-if="$slots.default" class="alerta__cuerpo"><slot /></div>
    </div>
  </div>
</template>

<style scoped>
.alerta {
  --tono: var(--color-primario);
  --tono-suave: var(--color-info-suave);

  display: flex;
  gap: 12px;
  padding: 15px 16px 15px 17px;
  border: 1px solid var(--tono);
  border-radius: var(--radio-alerta);
  background: var(--tono-suave);
}

.alerta--exito {
  --tono: var(--color-exito);
  --tono-suave: var(--color-exito-suave);
}

.alerta--advertencia {
  --tono: var(--color-advertencia);
  --tono-suave: var(--color-advertencia-suave);
}

.alerta--peligro {
  --tono: var(--color-peligro);
  --tono-suave: var(--color-peligro-suave);
}

.alerta__punto {
  flex-shrink: 0;
  width: 10px;
  height: 10px;
  margin-top: 5px;
  border-radius: 50%;
  background: var(--tono);
}

.alerta__texto {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.alerta__titulo {
  margin: 0;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  line-height: var(--line-height-normal);
  color: var(--tono);
}

.alerta__cuerpo {
  margin: 0;
  font-size: var(--font-size-xs);
  line-height: var(--line-height-normal);
  color: var(--color-texto);
}
</style>
