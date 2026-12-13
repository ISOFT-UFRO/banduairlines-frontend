<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue';

interface Props {
  autoRedirigir?: boolean;
  delayMs?: number;
}

const props = withDefaults(defineProps<Props>(), {
  autoRedirigir: false,
  delayMs: 2500,
});

const emit = defineEmits<{
  (e: 'completado'): void;
}>();

let timer: ReturnType<typeof setTimeout> | null = null;

onMounted(() => {
  if (props.autoRedirigir) {
    timer = setTimeout(() => {
      emit('completado');
    }, props.delayMs);
  }
});

onUnmounted(() => {
  if (timer !== null) {
    clearTimeout(timer);
    timer = null;
  }
});
