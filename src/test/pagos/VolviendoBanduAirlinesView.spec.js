import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import VolviendoBanduAirlinesView from '../../views/pagos/VolviendoBanduAirlinesView.vue'

it('emite completado al finalizar la espera configurada', async () => {
  vi.useFakeTimers()
  const vista = mount(VolviendoBanduAirlinesView, { props: { autoRedirigir: true, delayMs: 300 } })
  await vi.advanceTimersByTimeAsync(299)
  expect(vista.emitted('completado')).toBeUndefined()
  await vi.advanceTimersByTimeAsync(1)
  expect(vista.emitted('completado')).toHaveLength(1)
})

it('mantiene visible el retorno mientras el modo automático está desactivado', async () => {
  vi.useFakeTimers()
  const vista = mount(VolviendoBanduAirlinesView)
  await vi.advanceTimersByTimeAsync(3000)
  expect(vista.get('[role="status"] h1').text()).toBe('Volviendo a BanduAirlines')
  expect(vista.emitted('completado')).toBeUndefined()
})

it('cancela el retorno pendiente al desmontar la vista', () => {
  vi.useFakeTimers()
  const vista = mount(VolviendoBanduAirlinesView, { props: { autoRedirigir: true } })
  vista.unmount()
  expect(vi.getTimerCount()).toBe(0)
})
