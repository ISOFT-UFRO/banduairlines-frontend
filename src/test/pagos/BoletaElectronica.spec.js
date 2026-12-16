import { mount } from '@vue/test-utils'
import { expect, it } from 'vitest'
import BoletaElectronica from '../../components/pagos/BoletaElectronica.vue'

const boleta = {
  rutEmisor: '00.000.000-0',
  numeroBoleta: 1001,
  fechaEmision: '11-11-2026',
  horaEmision: '09:30',
  formaEmision: 'Web',
  receptorNombre: 'Persona de prueba',
  receptorRut: '11.111.111-1',
  receptorDireccion: 'Dirección de prueba',
  codigoReserva: 'TEST01',
  itinerario: [
    { origen: 'TCO', destino: 'SCL', fechaHora: '12 NOV 08:00', vuelo: 'BD 101', estado: 'OK' },
    { origen: 'SCL', destino: 'TCO', fechaHora: '19 NOV 16:00', vuelo: 'BD 102', estado: 'OK' },
  ],
  condicionTarifa: 'Flexible',
  billeteIata: 'TEST-1001',
  items: [
    { cantidad: 1, descripcion: 'Pasaje', pasajero: 'Pasajero A', precioUnitarioCLP: 100000, montoCLP: 100000 },
    { cantidad: 2, descripcion: 'Equipaje', pasajero: 'Pasajero B', precioUnitarioCLP: 10000, montoCLP: 20000 },
  ],
  montoNetoCLP: 120000,
  ivaCLP: 22800,
  totalCLP: 142800,
  formaPago: 'Tarjeta de prueba',
  ordenFlow: 'FLOW-TEST-001',
  estadoPago: 'Aprobado',
}

it('identifica la reserva, el pago y ambos vuelos con los datos recibidos', () => {
  const vista = mount(BoletaElectronica, { props: { boleta } })
  const texto = vista.get('article').text()
  for (const dato of [boleta.codigoReserva, boleta.receptorNombre, boleta.ordenFlow, boleta.estadoPago]) {
    expect(texto).toContain(dato)
  }
  const tramos = vista.findAll('.itinerario-row')
  expect(tramos).toHaveLength(2)
  boleta.itinerario.forEach(({ origen, destino, vuelo }, indice) => {
    expect(tramos[indice].findAll('.iata-code').map(c => c.text())).toEqual([origen, destino])
    expect(tramos[indice].text()).toContain(vuelo)
  })
})

it('asocia cada cargo a su pasajero y presenta neto, IVA y total en pesos chilenos', () => {
  const vista = mount(BoletaElectronica, { props: { boleta } })
  const filas = vista.findAll('tbody tr')
  expect(filas).toHaveLength(2)
  const celdas = filas[1].findAll('td').map(celda => celda.text())
  expect(celdas[0]).toBe('2')
  expect(celdas[1]).toContain('Equipaje')
  expect(celdas[1]).toContain('Pasajero B')
  expect(celdas.slice(2)).toEqual(['10.000', '20.000'])
  expect(filas[0].text()).toContain('Pasajero A')
  expect(vista.findAll('.total-row').map(fila => fila.text())).toEqual([
    expect.stringMatching(/Monto Neto\s*\$ 120\.000/),
    expect.stringMatching(/I\.V\.A\. \(19%\)\s*\$ 22\.800/),
    expect.stringMatching(/TOTAL\s*\$ 142\.800/),
  ])
})
