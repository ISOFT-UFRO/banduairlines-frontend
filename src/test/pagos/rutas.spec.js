import { mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'
import { expect, it, vi } from 'vitest'
import rutasPagos from '../../router/pagos/routes'
import RedireccionandoFlowView from '../../views/pagos/RedireccionandoFlowView.vue'
import VolviendoBanduAirlinesView from '../../views/pagos/VolviendoBanduAirlinesView.vue'
import ErrorPagoView from '../../views/pagos/ErrorPagoView.vue'

async function abrirRuta(url) {
  const router = createRouter({ history: createMemoryHistory(), routes: rutasPagos })
  await router.push(url)
  await router.isReady()
  return mount(RouterView, { global: { plugins: [router] } })
}

it.each([
  ['/pagos/redireccionando?auto=true&urlFlow=%23pasarela', true, '#pasarela'],
  ['/pagos/redireccionando', false, ''],
  ['/pagos/redireccionando?auto=false&urlFlow=a&urlFlow=b', false, ''],
])('entrega los parámetros de %s a la vista de Flow', async (url, automatico, destino) => {
  const pagina = await abrirRuta(url)
  const vista = pagina.getComponent(RedireccionandoFlowView)
  expect(vista.props('autoRedirigir')).toBe(automatico)
  expect(vista.props('urlFlow')).toBe(destino)
})

it.each([
  ['/pago/resultado?auto=true', true],
  ['/pago/resultado', false],
])('carga el retorno de Flow desde %s', async (url, automatico) => {
  const pagina = await abrirRuta(url)
  expect(pagina.getComponent(VolviendoBanduAirlinesView).props('autoRedirigir')).toBe(automatico)
})

it.each([
  ['/pagos/error?tipo=tiempo-agotado', 'Tiempo de transacción agotado'],
  ['/pagos/error', 'No pudimos procesar el pago'],
  ['/pagos/error?tipo=desconocido', 'No pudimos procesar el pago'],
])('presenta el error correspondiente a %s y permite pedir un reintento', async (url, mensaje) => {
  const pagina = await abrirRuta(url)
  expect(pagina.get('[role="alert"] h1').text()).toBe(mensaje)
  const reintentar = pagina.get('button')
  expect(reintentar.text()).toBe('Volver a intentar')
  await reintentar.trigger('click')
  expect(pagina.getComponent(ErrorPagoView).emitted('reintentar')).toHaveLength(1)
})

it('muestra el comprobante en la ruta de boleta y permite imprimirlo', async () => {
  const imprimir = vi.spyOn(window, 'print').mockImplementation(() => {})
  const pagina = await abrirRuta('/pagos/boleta')
  expect(pagina.get('article').text()).toContain('TOTAL')
  const descargar = pagina.get('button')
  expect(descargar.text()).toBe('Descargar comprobante')
  expect(imprimir).not.toHaveBeenCalled()
  await descargar.trigger('click')
  expect(imprimir).toHaveBeenCalledTimes(1)
})
