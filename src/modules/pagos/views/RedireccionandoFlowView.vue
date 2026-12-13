<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue';

interface Props {
  urlFlow?: string;
  autoRedirigir?: boolean;
  delayMs?: number;
}

const props = withDefaults(defineProps<Props>(), {
  urlFlow: '',
  autoRedirigir: false,
  delayMs: 2500,
});

const emit = defineEmits<{
  (e: 'redirigir'): void;
}>();

let timerRedireccion: ReturnType<typeof setTimeout> | null = null;

onMounted(() => {
  if (props.autoRedirigir) {
    timerRedireccion = setTimeout(() => {
      emit('redirigir');
      if (props.urlFlow) {
        window.location.href = props.urlFlow;
      }
    }, props.delayMs);
  }
});

onUnmounted(() => {
  if (timerRedireccion !== null) {
    clearTimeout(timerRedireccion);
    timerRedireccion = null;
  }
});
