import { computed } from 'vue'
import { usarDatosAdministracion } from './usarDatosAdministracion'
import { listarAeropuertos } from '../../services/administracion/rutas'
import { buscarViajes } from '../../services/administracion/viajes'
import type { CriteriosVuelo } from '../../services/administracion/vuelos'

export function usarResultadosViajes(criteria: () => CriteriosVuelo | undefined) {
  const airports = usarDatosAdministracion(signal => criteria() ? listarAeropuertos(signal) : undefined)
  const trips = usarDatosAdministracion(signal => {
    const options = criteria()
    if (!options) return
    const from = airports.data.value?.find(item => item.id === options.origin)
    const to = airports.data.value?.find(item => item.id === options.destination)
    if (from && to) return buscarViajes(from.codigoIata, to.codigoIata, options.date, signal)
  })

  const loading = computed(() => airports.loading.value || trips.loading.value)
  const error = computed(() => {
    const failure = airports.error.value || trips.error.value
    const options = criteria()
    const catalog = airports.data.value
    if (failure || !options || !catalog) return failure
    if (!catalog.some(item => item.id === options.origin)) return 'El aeropuerto de origen no está en el catálogo.'
    if (!catalog.some(item => item.id === options.destination)) return 'El aeropuerto de destino no está en el catálogo.'
    return ''
  })
  return {
    data: trips.data, loading, error,
    refresh: () => { if (airports.error.value) airports.refresh(); else trips.refresh() },
  }
}
