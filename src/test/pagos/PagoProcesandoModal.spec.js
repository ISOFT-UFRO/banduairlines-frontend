import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import PagoProcesandoModal from '../../components/pagos/PagoProcesandoModal.vue'

const dialogo = () => document.body.querySelector('[role="dialog"]')
const tiempo = () => dialogo().querySelector('[aria-live]').textContent.trim()

it('muestra la cuenta inicial y cambia de minuto en el diálogo', async () => {
  vi.useFakeTimers()
  mount(PagoProcesandoModal, { props: { visible: true } })

  expect(tiempo()).toBe('2:59')
  await vi.advanceTimersByTimeAsync(119_000)
  expect(tiempo()).toBe('1:00')
  await vi.advanceTimersByTimeAsync(1000)
  expect(tiempo()).toBe('0:59')
})

it('emite timeout una sola vez al llegar a cero', async () => {
  vi.useFakeTimers()
  const modal = mount(PagoProcesandoModal, { props: { visible: true, duracionSegundos: 2 } })

  await vi.advanceTimersByTimeAsync(1999)
  expect(modal.emitted('timeout')).toBeUndefined()
  await vi.advanceTimersByTimeAsync(1)
  expect(tiempo()).toBe('0:00')
  expect(modal.emitted('timeout')).toHaveLength(1)
  await vi.advanceTimersByTimeAsync(5000)
  expect(modal.emitted('timeout')).toHaveLength(1)
})

it('cancela la cuenta al ocultarse y la reinicia al volver a abrir', async () => {
  vi.useFakeTimers()
  const modal = mount(PagoProcesandoModal, { props: { visible: false, duracionSegundos: 3 } })
  expect(dialogo()).toBeNull()
  await modal.setProps({ visible: true })
  await vi.advanceTimersByTimeAsync(1000)
  expect(tiempo()).toBe('0:02')
  await modal.setProps({ visible: false })
  expect(dialogo()).toBeNull()
  await vi.advanceTimersByTimeAsync(3000)
  expect(modal.emitted('timeout')).toBeUndefined()
  await modal.setProps({ visible: true })
  expect(tiempo()).toBe('0:03')
})

it('retira el diálogo y su temporizador al salir de la pantalla', () => {
  vi.useFakeTimers()
  const modal = mount(PagoProcesandoModal, { props: { visible: true } })
  modal.unmount()
  expect(dialogo()).toBeNull()
  expect(vi.getTimerCount()).toBe(0)
})
