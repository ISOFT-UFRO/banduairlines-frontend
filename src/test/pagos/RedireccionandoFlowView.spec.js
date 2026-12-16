import { mount } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import RedireccionandoFlowView from '../../views/pagos/RedireccionandoFlowView.vue'

// Un fragmento permite observar la navegación sin contactar a Flow.
const destino = '#pasarela-simulada'
afterEach(() => window.history.replaceState(null, '', window.location.pathname))

it('espera la demora configurada antes de emitir y navegar al destino recibido', async () => {
  vi.useFakeTimers()
  const vista = mount(RedireccionandoFlowView, {
    props: { autoRedirigir: true, delayMs: 500, urlFlow: destino },
  })
  await vi.advanceTimersByTimeAsync(499)
  expect(vista.emitted('redirigir')).toBeUndefined()
  expect(window.location.hash).toBe('')
  await vi.advanceTimersByTimeAsync(1)
  expect(vista.emitted('redirigir')).toHaveLength(1)
  expect(window.location.hash).toBe(destino)
})

it('permanece en la vista con la redirección automática desactivada por defecto', async () => {
  vi.useFakeTimers()
  const vista = mount(RedireccionandoFlowView, { props: { urlFlow: destino } })
  await vi.advanceTimersByTimeAsync(3000)
  expect(vista.emitted('redirigir')).toBeUndefined()
  expect(window.location.hash).toBe('')
})

it('avisa al terminar la espera aunque no haya URL', async () => {
  vi.useFakeTimers()
  const urlInicial = window.location.href
  const vista = mount(RedireccionandoFlowView, { props: { autoRedirigir: true } })
  await vi.advanceTimersByTimeAsync(2500)
  expect(vista.emitted('redirigir')).toHaveLength(1)
  expect(window.location.href).toBe(urlInicial)
})

it('cancela la navegación pendiente si el usuario sale antes', async () => {
  vi.useFakeTimers()
  const vista = mount(RedireccionandoFlowView, {
    props: { autoRedirigir: true, urlFlow: destino },
  })
  vista.unmount()
  await vi.advanceTimersByTimeAsync(3000)
  expect(window.location.hash).toBe('')
})
