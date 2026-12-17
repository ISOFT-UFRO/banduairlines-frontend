import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'
import { afterEach, expect, it, vi } from 'vitest'
import rutasPagos from '../../router/pagos/routes'
import RedireccionandoFlowView from '../../views/pagos/RedireccionandoFlowView.vue'
import VolviendoBanduAirlinesView from '../../views/pagos/VolviendoBanduAirlinesView.vue'
import ErrorPagoView from '../../views/pagos/ErrorPagoView.vue'

// Destinos de otros módulos: solo hace falta que existan para comprobar a dónde navega Pagos.
const destino = { template: '<p>destino</p>' }
const rutasExternas = [
  { path: '/', component: destino },
  { path: '/reserva', component: destino },
  { path: '/reserva/confirmacion', component: destino },
]

afterEach(() => sessionStorage.clear())

async function abrirRuta(url) {
  const router = createRouter({ history: createMemoryHistory(), routes: [...rutasPagos, ...rutasExternas] })
  await router.push(url)
  await router.isReady()
  const pagina = mount(RouterView, { global: { plugins: [router] } })
  await flushPromises()
  return { pagina, router }
}

function respuestaJson(cuerpo, status = 200) {
  return new Response(JSON.stringify(cuerpo), { status, headers: { 'Content-Type': 'application/json' } })
}

const boletaApi = {
  boletaId: 21,
  numeroBoleta: 2000021,
  fechaEmision: '2026-09-15T18:42:10Z',
  formaEmision: 'VENTA_WEB',
  reservaId: 7,
  codigoReserva: 'K7QX2M',
  receptor: 'Javiera Muñoz',
  pasajeros: ['Javiera Muñoz'],
  lineas: [
    { concepto: 'TARIFA', descripcion: 'Pasaje SCL–CUN', montoCLP: 129000 },
    { concepto: 'DESCUENTO', descripcion: 'Código VERANO', montoCLP: -10000 },
  ],
  descuentoCLP: 10000,
  totalCLP: 119000,
  pago: { estado: 'PAGADO', medioPago: { nombre: 'Visa', ultimosDigitos: '4521' }, ordenFlow: 3849571, fechaPago: '2026-09-15T18:42:10Z' },
}

it.each([
  ['/pago/redireccionando?auto=true&urlFlow=%23pasarela', true, '#pasarela'],
  ['/pago/redireccionando?auto=true&urlFlow=https%3A%2F%2Fsandbox.flow.cl%2Fpago', true, 'https://sandbox.flow.cl/pago'],
  ['/pago/redireccionando', false, ''],
  ['/pago/redireccionando?auto=false&urlFlow=a&urlFlow=b', false, ''],
  ['/pago/redireccionando?auto=true&urlFlow=javascript%3Aalert(1)', true, ''],
])('entrega los parámetros de %s a la vista de Flow', async (url, automatico, urlFlow) => {
  const { pagina } = await abrirRuta(url)
  const vista = pagina.getComponent(RedireccionandoFlowView)
  expect(vista.props('autoRedirigir')).toBe(automatico)
  expect(vista.props('urlFlow')).toBe(urlFlow)
})

it.each([
  ['/pago/resultado?auto=true', true, null],
  ['/pago/resultado', false, null],
  ['/pago/resultado?pagoId=15', true, 15],
  ['/pago/resultado?pagoId=abc', false, null],
])('carga el retorno de Flow desde %s', async (url, automatico, pagoId) => {
  vi.spyOn(globalThis, 'fetch').mockImplementation(() => new Promise(() => {}))
  const { pagina } = await abrirRuta(url)
  const vista = pagina.getComponent(VolviendoBanduAirlinesView)
  expect(vista.props('autoRedirigir')).toBe(automatico)
  expect(vista.props('pagoId')).toBe(pagoId)
})

it.each([
  ['PAGADO', '/reserva/confirmacion', { id: '7' }],
  ['PENDIENTE', '/reserva/confirmacion', { id: '7' }],
  ['RECHAZADO', '/pago/error', { reservaId: '7' }],
])('tras volver de Flow con un pago %s lleva a %s', async (estado, ruta, query) => {
  vi.useFakeTimers()
  const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(respuestaJson({ pagoId: 15, reservaId: 7, estado }))
  const { router } = await abrirRuta('/pago/resultado?pagoId=15')
  await vi.advanceTimersByTimeAsync(2500)
  await flushPromises()
  expect(fetch.mock.calls[0][0]).toBe('/api/v1/pagos/15')
  expect(router.currentRoute.value.path).toBe(ruta)
  expect(router.currentRoute.value.query).toEqual(query)
})

it('envía el token de la compra de invitado al consultar el pago', async () => {
  vi.useFakeTimers()
  sessionStorage.setItem('bandu.reserva.borrador', JSON.stringify({ reservaId: 7 }))
  sessionStorage.setItem('bandu.reserva.token.7', 'token-invitado')
  const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(respuestaJson({ pagoId: 15, reservaId: 7, estado: 'PAGADO' }))
  await abrirRuta('/pago/resultado?pagoId=15')
  await vi.advanceTimersByTimeAsync(2500)
  expect(fetch.mock.calls[0][1].headers.get('X-Compra-Token')).toBe('token-invitado')
})

it.each([
  ['/pago/error?tipo=tiempo-agotado', 'Tiempo de transacción agotado'],
  ['/pago/tiempo-agotado', 'Tiempo de transacción agotado'],
  ['/pago/error', 'No pudimos procesar el pago'],
  ['/pago/error?tipo=desconocido', 'No pudimos procesar el pago'],
])('presenta el error correspondiente a %s y permite pedir un reintento', async (url, mensaje) => {
  const { pagina } = await abrirRuta(url)
  expect(pagina.get('[role="alert"] h1').text()).toBe(mensaje)
  const reintentar = pagina.get('button')
  expect(reintentar.text()).toBe('Volver a intentar')
  await reintentar.trigger('click')
  expect(pagina.getComponent(ErrorPagoView).emitted('reintentar')).toHaveLength(1)
})

it.each([
  ['/pago/error?reservaId=7', '/reserva', 'resumen'],
  ['/pago/error', '/', ''],
])('al reintentar desde %s vuelve a %s', async (url, ruta, hash) => {
  const { pagina, router } = await abrirRuta(url)
  await pagina.get('button').trigger('click')
  await flushPromises()
  expect(router.currentRoute.value.path).toBe(ruta)
  expect(router.currentRoute.value.hash).toBe(hash ? `#${hash}` : '')
})

it('vuelve al resumen si hay una compra en curso aunque la URL no traiga la reserva', async () => {
  sessionStorage.setItem('bandu.reserva.borrador', JSON.stringify({ reservaId: 7 }))
  const { pagina, router } = await abrirRuta('/pago/tiempo-agotado')
  await pagina.get('button').trigger('click')
  await flushPromises()
  expect(router.currentRoute.value.fullPath).toBe('/reserva#resumen')
})

it('muestra la boleta de la reserva consultada al backend con el token de compra', async () => {
  sessionStorage.setItem('bandu.reserva.token.7', 'token-invitado')
  const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(respuestaJson(boletaApi))
  const { pagina } = await abrirRuta('/pago/boleta?reservaId=7')
  expect(fetch.mock.calls[0][0]).toBe('/api/v1/pagos/reservas/7/boleta')
  expect(fetch.mock.calls[0][1].headers.get('X-Compra-Token')).toBe('token-invitado')
  const texto = pagina.get('article').text()
  for (const dato of ['K7QX2M', 'Javiera Muñoz', '2000021', '#3849571', 'PAGO APROBADO', 'Visa', '119.000']) {
    expect(texto).toContain(dato)
  }
})

it('desglosa neto e IVA desde el total y no repite el descuento', async () => {
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(respuestaJson(boletaApi))
  const { pagina } = await abrirRuta('/pago/boleta?reservaId=7')
  const filas = pagina.findAll('tbody tr').map((fila) => fila.text())
  expect(filas).toHaveLength(2)
  expect(filas[1]).toContain('Código VERANO')
  expect(filas[1]).toContain('-10.000')
  const totales = pagina.get('.totales-box').text()
  // 119.000 / 1,19 = 100.000 neto; IVA = 119.000 - 100.000.
  expect(totales).toMatch(/Monto Neto\s*\$ 100\.000/)
  expect(totales).toMatch(/I\.V\.A\. \(19%\)\s*\$ 19\.000/)
  expect(totales).toMatch(/TOTAL\s*\$ 119\.000/)})

it('pide la boleta por id con la sesión del pasajero', async () => {
  sessionStorage.setItem('banduairlines.sesion', JSON.stringify({ token: 'jwt', rol: 'PASAJERO', nombre: 'J' }))
  const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(respuestaJson(boletaApi))
  await abrirRuta('/pago/boleta?boletaId=21')
  expect(fetch.mock.calls[0][0]).toBe('/api/v1/pagos/boletas/21')
  expect(fetch.mock.calls[0][1].headers.get('Authorization')).toBe('Bearer jwt')
})

it('descarga el PDF de la boleta desde el backend', async () => {
  const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(respuestaJson(boletaApi))
  const { pagina } = await abrirRuta('/pago/boleta?reservaId=7')
  fetch.mockResolvedValueOnce(new Response(new Blob(['%PDF']), { status: 200, headers: { 'Content-Type': 'application/pdf' } }))
  URL.createObjectURL = vi.fn(() => 'blob:boleta')
  URL.revokeObjectURL = vi.fn()
  const clic = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  const descargar = pagina.get('button')
  expect(descargar.text()).toBe('Descargar comprobante')
  await descargar.trigger('click')
  await flushPromises()
  expect(fetch.mock.calls[1][0]).toBe('/api/v1/pagos/boletas/21/pdf')
  expect(clic).toHaveBeenCalledTimes(1)
})

it.each([
  ['/pago/boleta', 'No indicaste qué boleta quieres ver.'],
  ['/pago/boleta?reservaId=x', 'No indicaste qué boleta quieres ver.'],
])('avisa si falta la boleta en %s sin llamar al backend', async (url, mensaje) => {
  const fetch = vi.spyOn(globalThis, 'fetch')
  const { pagina } = await abrirRuta(url)
  expect(pagina.get('[role="alert"]').text()).toContain(mensaje)
  expect(fetch).not.toHaveBeenCalled()
})

it('explica el error si el backend no encuentra la boleta', async () => {
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(respuestaJson({ code: 'NO_ENCONTRADO', message: 'x' }, 404))
  const { pagina } = await abrirRuta('/pago/boleta?reservaId=7')
  expect(pagina.get('[role="alert"]').text()).toContain('No encontramos una boleta para esta compra')
  expect(pagina.get('button').text()).toBe('Reintentar')
})
