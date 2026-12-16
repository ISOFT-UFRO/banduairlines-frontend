import test from 'node:test'
import assert from 'node:assert/strict'
import { crearServicioFidelizacion, mensajeFidelizacion } from '../../services/cuentas/fidelizacionResumenService.ts'

test('consulta resumen e historial con los parámetros RF7, sin recalcular datos', async () => {
  const respuestas = [
    { puntosDisponibles: 9, millasAcumuladas: 15.625, progreso: { porcentaje: 43 } },
    { contenido: [{ cantidadPuntos: -25 }], totalPaginas: 3, pagina: 0 },
    { contenido: [], totalPaginas: 3, pagina: 2 },
  ]
  const visitas = []
  const servicio = crearServicioFidelizacion(async (ruta, config) => {
    assert.equal(config.method, 'GET')
    assert.equal(config.cache, 'no-store')
    visitas.push(ruta)
    return respuestas[visitas.length - 1]
  })
  assert.equal(await servicio.resumen(), respuestas[0])
  assert.equal(await servicio.movimientos(), respuestas[1])
  assert.equal(await servicio.movimientos(2, 10), respuestas[2])
  assert.deepEqual(visitas, [
    '/api/v1/cuentas/actual/fidelizacion',
    '/api/v1/cuentas/actual/fidelizacion/movimientos?pagina=0&tamano=20',
    '/api/v1/cuentas/actual/fidelizacion/movimientos?pagina=2&tamano=10',
  ])
})

test('rechaza paginaciones inválidas sin enviar solicitudes', async () => {
  const servicio = crearServicioFidelizacion(() => assert.fail('No debe llamar a la API'))
  for (const [pagina, tamano] of [[-1,20],[0,0],[0,101],[0.25,1],[0,1.5]]) {
    await assert.rejects(servicio.movimientos(pagina, tamano), RangeError)
  }
})

test('distingue sesión, autorización y movimientos no disponibles', async () => {
  const error = Object.assign(new Error('Ups'), { status: 502, code: 'MOVIMIENTOS_NO_DISPONIBLES' })
  const servicio = crearServicioFidelizacion(async () => { throw error })
  await assert.rejects(servicio.movimientos(), (resultado) => resultado === error)
  assert.match(mensajeFidelizacion(error, 'Error'), /movimientos no están disponibles/)
  assert.match(mensajeFidelizacion({ status: 401 }, 'Error'), /sesión venció/)
  assert.match(mensajeFidelizacion({ status: 403 }, 'Error'), /solo para pasajeros/)
})

test('reconoce la sesión vencida antes de enviar una solicitud', () => {
  assert.match(
    mensajeFidelizacion(new Error('Se requiere una sesión vigente.'), 'Error'),
    /sesión venció/,
  )
})
