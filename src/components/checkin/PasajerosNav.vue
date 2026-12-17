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
  background: #b7c9df;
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
  background: #0b2559;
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
  outline: 2px solid #005ae0;
  outline-offset: 2px;
  border-radius: 6px;
}

.punto {
  width: 9px;
  height: 9px;
  border: 1.5px solid #005ae0;
  border-radius: 50%;
  background: #fff;
}

.nombre {
  writing-mode: vertical-rl;
  font-size: 9px;
  color: #5b6b82;
  white-space: nowrap;
}

.activo .punto {
  background: #005ae0;
}

.activo .nombre {
  font-weight: 700;
  color: #0b2559;
}
</style>
