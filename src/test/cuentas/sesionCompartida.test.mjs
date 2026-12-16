import assert from 'node:assert/strict'
import { after, afterEach, test } from 'node:test'
import { createServer } from 'vite'
import { createMemoryHistory, createRouter } from 'vue-router'
import { destinoTrasAcceso } from '../../services/cuentas/navegacionCuentas.ts'

const vite = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})
const api = await vite.ssrLoadModule('/src/services/cuentas/inicioSesionService.ts')
const fetchOriginal = globalThis.fetch
const clave = 'banduairlines.sesion'
const privada = 'banduairlines.cuentas.sesion'
const usuario = {
  idUsuario: 1, nombres: 'Ana', apellidos: 'Rojas', correo: 'ana@example.org',
  rol: 'PASAJERO', nivel: 'BASICO',
}
const respuesta = {
  credencialAcceso: 'acceso', credencialRenovacion: 'renovacion',
  segundosExpiracion: 300, tipoCredencial: 'Bearer', usuario,
}

after(() => vite.close())
afterEach(() => {
  api.limpiarSesionLocal()
  globalThis.fetch = fetchOriginal
})

test('inicia sesión sin DOM ni almacenamiento del navegador', async () => {
  globalThis.fetch = async () => Response.json(respuesta)
  await api.iniciarSesion({ correo: usuario.correo, contrasena: 'ejemplo' })
  assert.equal(api.obtenerCredencialAcceso(), 'acceso')
})

test('publica la sesión mínima, actualiza nombre y token y limpia ambas claves al salir', async t => {
  const datos = new Map()
  const eventos = []
  // Simular el contrato en memoria sin escribir en el almacenamiento de Node.
  const originales = ['sessionStorage', 'window'].map(k => [k, Object.getOwnPropertyDescriptor(globalThis, k)])
  t.after(() => {
    for (const [k, descriptor] of originales) {
      if (descriptor) Object.defineProperty(globalThis, k, descriptor)
      else delete globalThis[k]
    }
  })
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: {
    setItem: (k, v) => datos.set(k, v), removeItem: k => datos.delete(k), getItem: k => datos.get(k),
  } })
  globalThis.window = new EventTarget()
  window.addEventListener('banduairlines:sesion-cambiada', () => eventos.push(datos.get(clave)))
  globalThis.fetch = async url => {
    if (url.endsWith('/cierre-sesion')) return new Response(null, { status: 204 })
    if (url.endsWith('/renovacion')) return Response.json({
      ...respuesta, credencialAcceso: 'nuevo', credencialRenovacion: 'segunda',
    })
    return Response.json(respuesta)
  }
  await api.iniciarSesion({ correo: usuario.correo, contrasena: 'ejemplo' })
  assert.deepEqual(JSON.parse(eventos[0]), { token: 'acceso', rol: 'PASAJERO', nombre: 'Ana Rojas' })
  api.actualizarDatosSesion({ nombres: 'María' })
  assert.equal(JSON.parse(eventos[1]).nombre, 'María Rojas')
  await api.renovarSesion()
  assert.equal(JSON.parse(eventos[2]).token, 'nuevo')
  assert.equal(JSON.parse(datos.get(privada)).credencialRenovacion, 'segunda')
  await api.cerrarSesion()
  assert.equal(eventos.length, 4)
  assert.equal(eventos[3], undefined)
  assert.equal(datos.size, 0)
})

test('solo admite retornos internos registrados y conserva la consulta', () => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: ['/reserva', '/cuentas/inicio-sesion'].map(path => ({ path, component: {} })),
  })
  assert.equal(destinoTrasAcceso(router, '/reserva?id=12'), '/reserva?id=12')
  for (const destino of ['https://example.org', '//example.org', '/cuentas/inicio-sesion', null]) {
    assert.equal(destinoTrasAcceso(router, destino), '/cuentas/perfil')
  }
})
