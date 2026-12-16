<script setup lang="ts">
withDefaults(
  defineProps<{
    etiqueta: string
    valor?: string
    destacada?: boolean
  }>(),
  {
    valor: '',
    destacada: false,
  },
)
</script>

<!-- Usar dentro de un <dl>. -->
<template>
  <div class="fila" :class="{ 'fila--destacada': destacada }">
    <dt class="fila__etiqueta">{{ etiqueta }}</dt>
    <dd class="fila__valor">
      <slot>{{ valor }}</slot>
    </dd>
  </div>
</template>

<style scoped>
.fila {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.fila__etiqueta {
  color: var(--color-texto-secundario);
}

.fila__valor {
  margin: 0;
  font-weight: 500;
  text-align: right;
  color: var(--color-texto);
}

.fila--destacada .fila__etiqueta {
  font-weight: 600;
  color: var(--color-texto);
}

.fila--destacada .fila__valor {
  font-size: 20px;
  font-weight: 700;
  line-height: 28px;
  white-space: nowrap;
  color: var(--color-exito);
}
</style>
