<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    modelValue: number
    min?: number
    max?: number
    etiqueta?: string
  }>(),
  {
    min: 0,
    max: Number.POSITIVE_INFINITY,
    etiqueta: 'cantidad',
  },
)

const emit = defineEmits<{
  'update:modelValue': [valor: number]
}>()

const puedeRestar = computed(() => props.modelValue > props.min)
const puedeSumar = computed(() => props.modelValue < props.max)

function restar() {
  if (puedeRestar.value) emit('update:modelValue', props.modelValue - 1)
}

function sumar() {
  if (puedeSumar.value) emit('update:modelValue', props.modelValue + 1)
}
</script>

<template>
  <div class="contador" role="group" :aria-label="etiqueta">
    <button
      type="button"
      class="contador__boton"
      :disabled="!puedeRestar"
      :aria-label="`Quitar ${etiqueta}`"
      @click="restar"
    >
      −
    </button>
    <span class="contador__valor" aria-live="polite">{{ modelValue }}</span>
    <button
      type="button"
      class="contador__boton"
      :disabled="!puedeSumar"
      :aria-label="`Agregar ${etiqueta}`"
      @click="sumar"
    >
      +
    </button>
  </div>
</template>

<style scoped>
.contador {
  display: inline-flex;
  align-items: center;
  gap: 12px;
}

.contador__boton {
  width: 24px;
  height: 28px;
  padding: 0;
  border: 1px solid var(--color-border);
  border-radius: 6px;
  background: var(--color-bg-surface);
  color: var(--color-text-primary);
  font-size: var(--font-size-sm);
  line-height: 1;
  cursor: pointer;
}

.contador__boton:hover:not(:disabled) {
  border-color: var(--color-primary);
  color: var(--color-primary);
}

.contador__boton:disabled {
  color: var(--color-border-strong);
  cursor: not-allowed;
}

.contador__valor {
  min-width: 16px;
  text-align: center;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}
</style>
