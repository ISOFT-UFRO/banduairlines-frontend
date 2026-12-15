import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue'

export function useReloj(intervaloMs = 15_000): Ref<Date> {
  const ahora = ref(new Date())
  let temporizador: ReturnType<typeof setInterval> | undefined

  onMounted(() => {
    temporizador = setInterval(() => (ahora.value = new Date()), intervaloMs)
  })
  onBeforeUnmount(() => clearInterval(temporizador))

  return ahora
}
