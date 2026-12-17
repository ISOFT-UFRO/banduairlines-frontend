import assert from 'node:assert/strict'
import test from 'node:test'
import { crearServicioPagos } from '../../services/cuentas/historialPagosService.ts'

test('consulta solo los filtros informados y normaliza el código de reserva', async () => {
  const api = crearServicioPagos(async (ruta, init) => {
    assert.equal(ruta, '/api/v1/pagos/boletas/historial?pagina=1&tamano=10&desde=2026-01-01&codigoReserva=AB%26C')
    assert.equal(init.method, 'GET')
    return { contenido: [], pagina: 1, totalElementos: 0, totalPaginas: 0 }
  })
  await api.historial({ desde: '2026-01-01', hasta: '', codigoReserva: ' ab&c ' }, 1)
})

test('rechaza un historial mal formado en lugar de indicar que no hay pagos', async () => {
  const api = crearServicioPagos(async () => ({}))
  await assert.rejects(api.historial({ desde: '', hasta: '', codigoReserva: '' }), /incompleto/)
})

test('consulta bajo demanda el detalle, la boleta y el PDF mediante el ID del pago', async () => {
  const api = crearServicioPagos(async (ruta, init) => [ruta, init.headers?.Accept])
  assert.deepEqual(await api.detalle(23), ['/api/v1/pagos/23', undefined])
  assert.deepEqual(await api.boleta(23), ['/api/v1/pagos/boletas/23', undefined])
  assert.deepEqual(await api.pdf(23), ['/api/v1/pagos/boletas/23/pdf', 'application/pdf'])
})
