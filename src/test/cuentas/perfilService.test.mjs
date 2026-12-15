import assert from 'node:assert/strict'
import test from 'node:test'
import { crearServicioPerfil, mensajePerfil, sesionPerfilVencida } from '../../services/cuentas/perfilService.ts'

test('usa los métodos y cuerpos RF5, conservando ceros al enviar el código', async () => {
  const solicitudes = []
  const usuario = {
    idUsuario: 7,
    nombres: 'Ana',
    apellidos: 'Rojas',
    correo: 'ana@example.test',
    rol: 'PASAJERO',
    nivel: 'BASICO',
  }
  const solicitud = {
    idSolicitud: 12,
    correoEnmascarado: 'a***@example.test',
    fechaExpiracion: '2026-12-14T00:00:00Z',
  }
  const servicio = crearServicioPerfil(async (ruta, { method, body, headers, cache, redirect }) => {
    assert.equal(cache, 'no-store')
    assert.equal(redirect, 'error')
    if (body) assert.equal(headers['Content-Type'], 'application/json')
    solicitudes.push([method, ruta, body ? JSON.parse(body) : undefined])
    if (ruta.endsWith('/cambio-correo/solicitudes')) return solicitud
    if (ruta.endsWith('/cambio-correo/solicitudes/12')) return { ...usuario, correo: 'ana.nueva@example.test' }
    if (ruta.endsWith('/perfil')) return usuario
    if (ruta === '/api/v1/cuentas/actual') return usuario
  })
  assert.deepEqual(await servicio.consultar(), usuario)
  assert.deepEqual(
    await servicio.actualizar({ nombres: 'Ana', tipoDocumento: 'PASAPORTE', numeroDocumento: 'AB-1' }),
    usuario,
  )
  assert.deepEqual(await servicio.solicitarCorreo('ana@example.test'), solicitud)
  assert.equal((await servicio.confirmarCorreo(12, '000041')).correo, 'ana.nueva@example.test')
  await servicio.cancelarCorreo(12)
  await servicio.cambiarClave({
    contrasenaActual: 'Anterior1', nuevaContrasena: 'Nueva-123', confirmacionContrasena: 'Nueva-123',
  })
  const cuenta = '/api/v1/cuentas/actual'
  const correo = cuenta + '/cambio-correo/solicitudes'
  assert.deepEqual(solicitudes, [
    ['GET', cuenta, undefined],
    ['PATCH', cuenta + '/perfil', { nombres: 'Ana', tipoDocumento: 'PASAPORTE', numeroDocumento: 'AB-1' }],
    ['POST', correo, { nuevoCorreo: 'ana@example.test' }],
    ['PUT', correo + '/12', { codigo: '000041' }],
    ['DELETE', correo + '/12', undefined],
    ['PUT', cuenta + '/contrasena', {
      contrasenaActual: 'Anterior1', nuevaContrasena: 'Nueva-123', confirmacionContrasena: 'Nueva-123',
    }],
  ])
})

test('rechaza respuestas incompletas y códigos o solicitudes inválidos', async () => {
  const llamadas = []
  const servicio = crearServicioPerfil(async (ruta) => {
    llamadas.push(ruta)
    return {}
  })
  await assert.rejects(servicio.consultar(), /perfil incompletos/)
  await assert.rejects(servicio.solicitarCorreo('ana@example.test'), /solicitud de cambio de correo incompleta/)
  await assert.rejects(servicio.confirmarCorreo(0, '000041'), RangeError)
  await assert.rejects(servicio.confirmarCorreo(12, '123'), RangeError)
  assert.throws(() => servicio.cancelarCorreo(-1), RangeError)
  assert.deepEqual(llamadas, [
    '/api/v1/cuentas/actual',
    '/api/v1/cuentas/actual/cambio-correo/solicitudes',
  ])
})

test('propaga rechazos y diferencia código incorrecto y sesión vencida', async () => {
  const error = Object.assign(new Error('Código inválido'), { status: 422, code: 'CODIGO_INCORRECTO' })
  const servicio = crearServicioPerfil(async () => { throw error })
  await assert.rejects(servicio.confirmarCorreo(12, '000041'), (resultado) => resultado === error)
  assert.match(mensajePerfil(error, 'Error'), /no coincide/)
  assert.match(mensajePerfil(Object.assign(new Error(), { status: 401 }), 'Error'), /iniciar sesión/)
  assert.equal(sesionPerfilVencida(Object.assign(new Error('Sin acceso'), { code: 'NO_AUTENTICADO' })), true)
  assert.equal(sesionPerfilVencida(new Error('Se requiere una sesión vigente.')), true)
  assert.match(mensajePerfil(new Error('Se requiere una sesión vigente.'), 'Error'), /iniciar sesión/)
  assert.equal(mensajePerfil(Object.assign(new Error('Interno'), { status: 500 }), 'No se pudo guardar'), 'No se pudo guardar')
})
