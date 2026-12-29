<script setup lang="ts">
export interface PasajeroNav {
  id: string
  nombre: string
}

defineProps<{ pasajeros: PasajeroNav[]; activo: string | null }>()
const emit = defineEmits<{ (e: 'seleccionar', id: string): void }>()
</script>

<template>
  <nav class="nav" aria-label="Pasajeros">
    <ol>
      <li v-for="(pasajero, i) in pasajeros" :key="pasajero.id">
        <span v-if="i > 0" class="separador" aria-hidden="true"></span>
        <button
          type="button"
          class="item"
          :class="{ activo: pasajero.id === activo }"
          :aria-current="pasajero.id === activo ? 'true' : undefined"
          @click="emit('seleccionar', pasajero.id)"
        >
          <span class="punto" aria-hidden="true"></span>
          <span class="nombre">{{ pasajero.nombre }}</span>
        </button>
      </li>
    </ol>
  </nav>
</template>

<style scoped>
.nav {
  padding: 10px 0;
  border-radius: 999px;
  background: var(--color-info-border);
}

ol {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin: 0;
  padding: 0;
  list-style: none;
}

li {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.separador {
  width: 1px;
  height: 18px;
  margin: 6px 0;
  background: var(--color-text-primary);
}

.item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 2px 6px;
  border: none;
  background: none;
  font: inherit;
  cursor: pointer;
}

.item:focus-visible {
  outline: 2px solid var(--color-border-focus);
  outline-offset: 2px;
  border-radius: 6px;
}

.punto {
  width: 9px;
  height: 9px;
  border: 1.5px solid var(--color-primary);
  border-radius: 50%;
  background: var(--color-bg-surface);
}

.nombre {
  writing-mode: vertical-rl;
  font-size: var(--font-size-2xs);
  color: var(--color-text-secondary);
  white-space: nowrap;
}

.activo .punto {
  background: var(--color-primary);
}

.activo .nombre {
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
}
</style>
