<script setup lang="ts">
import type { DestinoNavegacion, ElementoMigaPan } from '../../../types/checkin/navegacion'

defineProps<{
  elementos: ElementoMigaPan[]
}>()

const emit = defineEmits<{
  navegar: [destino: DestinoNavegacion]
}>()
</script>

<template>
  <nav class="miga-pan" aria-label="Ruta de navegación">
    <ol class="miga-pan__lista">
      <li v-for="(elemento, indice) in elementos" :key="indice" class="miga-pan__elemento">
        <button
          v-if="elemento.destino && indice < elementos.length - 1"
          type="button"
          class="miga-pan__enlace"
          @click="emit('navegar', elemento.destino)"
        >
          {{ elemento.etiqueta }}
        </button>
        <span v-else :aria-current="indice === elementos.length - 1 ? 'page' : undefined">
          {{ elemento.etiqueta }}
        </span>
      </li>
    </ol>
  </nav>
</template>

<style scoped>
.miga-pan__lista {
  display: flex;
  flex-wrap: wrap;
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: var(--font-size-xs);
  line-height: var(--line-height-normal);
  color: var(--color-texto-secundario);
}

.miga-pan__elemento + .miga-pan__elemento::before {
  content: '›';
  margin: 0 8px;
}

.miga-pan__enlace {
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  color: inherit;
  cursor: pointer;
}

.miga-pan__enlace:hover {
  color: var(--color-primario);
  text-decoration: underline;
}
</style>
