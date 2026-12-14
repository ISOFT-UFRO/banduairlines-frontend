<script setup lang="ts">
const props = defineProps<{ destino?: string }>();
const emit = defineEmits<{ regresar: [] }>();
function regresar() {
  emit('regresar');
  if (props.destino) window.location.assign(props.destino);

}
</script>

<template>
  <button type="button" class="regresar" @click="regresar">&lt; Regresar</button>
</template>

<style scoped>
button.regresar { display: inline-flex; align-items: center; justify-content: center; justify-self: start; width: fit-content; background: #0064df; color: #fff; border: 1px solid #0064df; border-radius: 7px; padding: 8px 22px; font: 500 13px system-ui, sans-serif; cursor: pointer; }
button.regresar:hover { background: #0055bf; }
button.regresar:focus-visible { outline: 2px solid #174c80; outline-offset: 3px; }
</style>
