<script setup lang="ts">
import { computed } from 'vue';

interface Props {
  tipo?: 'procesamiento' | 'tiempo-agotado';
}

const props = withDefaults(defineProps<Props>(), {
  tipo: 'procesamiento',
});

const emit = defineEmits<{
  (e: 'reintentar'): void;
}>();

const tituloError = computed<string>(() => {
  return props.tipo === 'tiempo-agotado'
    ? 'Tiempo de transacción agotado'
    : 'No pudimos procesar el pago';
});
</script>
