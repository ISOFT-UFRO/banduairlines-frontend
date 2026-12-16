import assert from 'node:assert/strict'
import { after, afterEach, test } from 'node:test'
import { createServer } from 'vite'

const vite = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})
const api = await vite.ssrLoadModule('/src/services/cuentas/inicioSesionService.ts')
const fetchOriginal = globalThis.fetch
const almacenamientoOriginal = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage')
const datos = new Map()
Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: {
  getItem: clave => datos.get(clave) ?? null,
  setItem: (clave, valor) => datos.set(clave, valor),
  removeItem: clave => datos.delete(clave),
} })

const usuario = {
  idUsuario: 1, nombres: 'Ana', apellidos: 'Rojas', correo: 'ana@example.org',
  rol: 'PASAJERO', nivel: 'BASICO',
}
const respuesta = {
  credencialAcceso: 'acceso', credencialRenovacion: 'renovacion',
  segundosExpiracion: 1, tipoCredencial: 'Bearer', usuario,
}
const ingreso = { correo: usuario.correo, contrasena: 'ejemplo' }

afterEach(() => {
  api.limpiarSesionLocal()
  datos.clear()
  globalThis.fetch = fetchOriginal
})
after(async () => {
  if (almacenamientoOriginal) Object.defineProperty(globalThis, 'sessionStorage', almacenamientoOriginal)
  else delete globalThis.sessionStorage
  await vite.close()
})

test('bloquea el acceso al vencer y restaura al terminar la renovación', async t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1_700_000_000_000 })
  let responder
  globalThis.fetch = async url => url.endsWith('/renovacion')
    ? new Promise(resolve => { responder = resolve })
    : Response.json(respuesta)
  await api.iniciarSesion(ingreso)
  const pendiente = api.renovarSesion()
  t.mock.timers.tick(1000)
  assert.equal(api.obtenerSesion(), null)
  assert.equal(api.usuarioActual.value, undefined)
  assert.equal(datos.has('banduairlines.sesion'), false)
  responder(Response.json({ ...respuesta, credencialAcceso: 'nuevo' }))
  await pendiente
  assert.equal(api.obtenerCredencialAcceso(), 'nuevo')
  assert.equal(api.usuarioActual.value.idUsuario, 1)
  assert.equal(JSON.parse(datos.get('banduairlines.sesion')).token, 'nuevo')
})

test('cierra la sesión si la renovación supera el plazo', async t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1_700_000_000_000 })
  let signal
  globalThis.fetch = async (url, opciones) => {
    if (url.endsWith('/renovacion')) {
      signal = opciones.signal
      return new Promise(() => {})
    }
    return Response.json({ ...respuesta, segundosExpiracion: 60 })
  }
  await api.iniciarSesion(ingreso)
  const rechazo = assert.rejects(api.renovarSesion())
  t.mock.timers.tick(15_000)
  await rechazo
  assert.equal(signal.aborted, true)
  assert.equal(api.usuarioActual.value, undefined)
  assert.equal(datos.has('banduairlines.sesion'), false)
  assert.match(api.avisoSesion.value, /renovar/)
})

test('una renovación anterior no reemplaza un nuevo inicio de sesión', async t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1_700_000_000_000 })
  let responder
  let ingresos = 0
  globalThis.fetch = async url => {
    if (url.endsWith('/renovacion')) return new Promise(resolve => { responder = resolve })
    ingresos++
    return Response.json({ ...respuesta, credencialAcceso: ingresos === 1 ? 'acceso' : 'otro' })
  }
  await api.iniciarSesion(ingreso)
  const rechazo = assert.rejects(api.renovarSesion())
  t.mock.timers.tick(1000)
  await api.iniciarSesion(ingreso)
  responder(Response.json({ ...respuesta, credencialAcceso: 'atrasado' }))
  await rechazo
  assert.equal(api.obtenerCredencialAcceso(), 'otro')
  assert.equal(JSON.parse(datos.get('banduairlines.sesion')).token, 'otro')
})
