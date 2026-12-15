import { ref, shallowRef, watchEffect } from 'vue'
import { sesionAdministracion, mensajeError } from '../../services/administracion/api'

export function usarDatosAdministracion<T>(load: (signal: AbortSignal) => Promise<T> | undefined) {
  const data = shallowRef<T>()
  const loading = ref(false)
  const error = ref('')
  const reload = ref(0)

  watchEffect(onCleanup => {
    void reload.value
    data.value = undefined
    error.value = ''
    loading.value = false
    if (!sesionAdministracion.value) return

    const controller = new AbortController()
    const signal = controller.signal
    onCleanup(() => controller.abort())
    const solicitar = load(signal)
    if (!solicitar) return

    loading.value = true
    solicitar.then(result => {
      if (!signal.aborted) data.value = result
    }).catch(cause => {
      if (!signal.aborted) error.value = mensajeError(cause)
    }).finally(() => {
      if (!signal.aborted) loading.value = false
    })
  })

  return { data, loading, error, refresh: () => { reload.value++ } }
}
