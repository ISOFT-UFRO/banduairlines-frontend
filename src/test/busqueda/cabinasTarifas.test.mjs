import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { fileURLToPath } from 'node:url'

registerHooks({
  resolve(specifier, context, nextResolve) {
    if ((specifier.startsWith('./') || specifier.startsWith('../')) && !/\.[cm]?[jt]s$/.test(specifier)) {
      const candidato = new URL(specifier + '.ts', context.parentURL)
      if (existsSync(fileURLToPath(candidato))) {
        return nextResolve(candidato.href, context)
      }
    }
    return nextResolve(specifier, context)
  },
})

const {
  aPayloadCabinas,
  cabinasDesdeAsientos,
  cabinasDesdeDisponibilidad,
  cabinasIniciales,
  capacidadTotalCabinas,
  validarCabinas,
} = await import('../../utils/busqueda/cabinas.ts')

const { claveCabina, etiquetaCabina, opcionesPorCabina, packsDeOpciones } = await import('../../utils/busqueda/tarifas.ts')

test('cabinasDesdeAsientos agrupa asientos por clase y recurre a Economy si no hay asientos', () => {
  const desdeAsientos = cabinasDesdeAsientos([
    { id: 1, aeronaveId: 10, fila: 1, letra: 'A', claseCabina: 'BUSINESS', esPreferente: true },
    { id: 2, aeronaveId: 10, fila: 2, letra: 'A', claseCabina: 'PREMIUM_ECONOMY', esPreferente: false },
    { id: 3, aeronaveId: 10, fila: 10, letra: 'A', claseCabina: 'ECONOMY', esPreferente: false },
    { id: 4, aeronaveId: 10, fila: 10, letra: 'B', claseCabina: 'ECONOMY', esPreferente: false },
  ], 4)

  assert.deepEqual(desdeAsientos, [
    { claseCabina: 'ECONOMY', habilitada: true, capacidad: 2 },
    { claseCabina: 'PREMIUM_ECONOMY', habilitada: true, capacidad: 1 },
    { claseCabina: 'BUSINESS', habilitada: true, capacidad: 1 },
  ])

  const sinMapa = cabinasDesdeAsientos([], 150)
  assert.deepEqual(sinMapa, cabinasIniciales(150))
})

test('validarCabinas exige al menos una clase activa, enteros positivos y tope de aeronave', () => {
  const sinActivas = cabinasIniciales(0)
  assert.match(validarCabinas(sinActivas), /al menos una clase/)

  const invalida = [
    { claseCabina: 'ECONOMY', habilitada: true, capacidad: 0 },
    { claseCabina: 'PREMIUM_ECONOMY', habilitada: false, capacidad: 0 },
    { claseCabina: 'BUSINESS', habilitada: false, capacidad: 0 },
  ]
  assert.match(validarCabinas(invalida), /mayor a 0/)

  const exceso = [
    { claseCabina: 'ECONOMY', habilitada: true, capacidad: 120 },
    { claseCabina: 'PREMIUM_ECONOMY', habilitada: true, capacidad: 30 },
    { claseCabina: 'BUSINESS', habilitada: true, capacidad: 20 },
  ]
  assert.equal(capacidadTotalCabinas(exceso), 170)
  assert.match(validarCabinas(exceso, 150), /supera los 150/)
  assert.equal(validarCabinas(exceso, 180), '')

  assert.deepEqual(aPayloadCabinas([
    { claseCabina: 'ECONOMY', habilitada: true, capacidad: 100 },
    { claseCabina: 'PREMIUM_ECONOMY', habilitada: false, capacidad: 10 },
    { claseCabina: 'BUSINESS', habilitada: true, capacidad: 12 },
  ]), [
    { claseCabina: 'ECONOMY', capacidad: 100 },
    { claseCabina: 'PREMIUM_ECONOMY', capacidad: 0 },
    { claseCabina: 'BUSINESS', capacidad: 12 },
  ])
})

test('cabinasDesdeDisponibilidad reconstruye el borrador desde la respuesta de disponibilidad', () => {
  const borrador = cabinasDesdeDisponibilidad([
    {
      vueloId: 7,
      codigoVuelo: 'BA107',
      claseCabina: 'ECONOMY',
      capacidadTotal: 90,
      asientosOcupados: 10,
      asientosDisponibles: 80,
      disponible: true,
      precioDesde: 29990,
      packsDisponibles: ['Light', 'Plus'],
    },
    {
      vueloId: 7,
      codigoVuelo: 'BA107',
      claseCabina: 'BUSINESS',
      capacidadTotal: 12,
      asientosOcupados: 2,
      asientosDisponibles: 10,
      disponible: true,
      precioDesde: 89990,
      packsDisponibles: ['Top'],
    },
  ])

  assert.deepEqual(borrador, [
    { claseCabina: 'ECONOMY', habilitada: true, capacidad: 90 },
    { claseCabina: 'PREMIUM_ECONOMY', habilitada: false, capacidad: 0 },
    { claseCabina: 'BUSINESS', habilitada: true, capacidad: 12 },
  ])
})

test('opcionesPorCabina agrupa tarifas por cabina y conserva combinaciones mixtas', () => {
  const packLight = {
    id: 1,
    nombre: 'Light',
    descripcion: null,
    incluyeEquipajeCabina: true,
    piezasBodegaIncluidas: 0,
    kgPorPiezaBodega: 0,
    incluyeSeleccionAsiento: false,
    incluyeEmbarquePrioritario: false,
    permiteCambios: false,
    multiplicadorMillas: 1,
  }

  const itinerario = {
    tipoItinerario: 'CON_CONEXION',
    cantidadEscalas: 1,
    aeropuertoEscalaIata: 'CCP',
    ciudadEscala: 'Concepción',
    tiempoEscalaMinutos: 45,
    horarioSalida: '2026-12-20T08:00:00',
    horarioLlegada: '2026-12-20T11:30:00',
    duracionTotalMinutos: 210,
    tramos: [
      {
        vueloId: 1,
        codigoVuelo: 'BA101',
        origenCodigoIata: 'ZCO',
        origenCiudad: 'Temuco',
        origenNombre: 'Araucanía',
        destinoCodigoIata: 'CCP',
        destinoCiudad: 'Concepción',
        destinoNombre: 'Carriel Sur',
        salidaProgramada: '2026-12-20T08:00:00',
        llegadaProgramada: '2026-12-20T09:00:00',
        duracionMinutos: 60,
        aeronaveModelo: 'A320',
        estadoVuelo: 'PROGRAMADO',
      },
      {
        vueloId: 2,
        codigoVuelo: 'BA102',
        origenCodigoIata: 'CCP',
        origenCiudad: 'Concepción',
        origenNombre: 'Carriel Sur',
        destinoCodigoIata: 'SCL',
        destinoCiudad: 'Santiago',
        destinoNombre: 'Arturo Merino Benítez',
        salidaProgramada: '2026-12-20T09:45:00',
        llegadaProgramada: '2026-12-20T11:30:00',
        duracionMinutos: 105,
        aeronaveModelo: 'A320',
        estadoVuelo: 'PROGRAMADO',
      },
    ],
    tarifas: [
      {
        pack: packLight,
        moneda: 'CLP',
        precioPorPasajero: 55000,
        precioTotalTarifas: 55000,
        tramos: [
          { vueloId: 1, codigoVuelo: 'BA101', tarifaId: 11, claseCabina: 'ECONOMY', precioPorPasajero: 25000 },
          { vueloId: 2, codigoVuelo: 'BA102', tarifaId: 12, claseCabina: 'BUSINESS', precioPorPasajero: 30000 },
        ],
      },
    ],
  }

  const opciones = opcionesPorCabina([itinerario], 'ECONOMY')
  assert.equal(opciones.length, 1)
  assert.equal(claveCabina(opciones[0].tarifa), 'ECONOMY+BUSINESS')
  assert.equal(etiquetaCabina('ECONOMY+BUSINESS'), 'Economy + Business')
})

test('packsDeOpciones arma las columnas con los packs que manda el back', () => {
  const tarifa = (nombre, precioPorPasajero) => ({ pack: { nombre }, precioPorPasajero, tramos: [] })
  const opciones = [
    { tarifas: [tarifa('Full', 120000), tarifa('Basic', 40000)] },
    { tarifas: [tarifa('Light', 60000), tarifa('Promo verano', 35000), tarifa(' basic ', 38000)] },
  ]

  assert.deepEqual(packsDeOpciones(opciones), ['Basic', 'Light', 'Full', 'Promo verano'])
  assert.deepEqual(packsDeOpciones([]), [])
})
