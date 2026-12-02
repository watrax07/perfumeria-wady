// menú de pagos
const db = require('./db');
const ui = require('./ui');
const { mostrarVenta } = require('./ventas');

const METODOS = ['EFECTIVO', 'TARJETA', 'TRANSFERENCIA'];

// ventas confirmadas sin pagar
async function pendientesDeCobro() {
  ui.mostrar(await db.consultar(
    "SELECT folio, fecha, cliente, total FROM vw_ventas WHERE estado = 'CONFIRMADA' ORDER BY fecha"
  ));
}

// registra el pago de una venta
async function registrarPago() {
  await pendientesDeCobro();
  const folio = await ui.entero('Folio de la venta a pagar');
  const venta = await mostrarVenta(folio);
  // con Enter se usa el total
  const importe = await ui.decimal('Importe recibido', venta ? venta.total : null);
  const metodo = await ui.elegir('Método de pago', METODOS);
  // el trigger revisa el pago y marca la venta como PAGADA
  await db.llamar('sp_pago_registrar', [folio, importe, metodo]);
  ui.ok('Pago registrado. La venta quedó como PAGADA.');
}

// submenú de pagos
async function menuPagos() {
  while (true) {
    const op = await ui.menu('PAGOS', [
      ['1', 'Registrar pago de una venta'],
      ['2', 'Ventas pendientes de cobro'],
      ['0', 'Volver']
    ]);
    try {
      switch (op) {
        case '1': await registrarPago(); break;
        case '2': await pendientesDeCobro(); break;
        case '0': return;
        default: console.log('  Opción no válida.');
      }
    } catch (e) {
      ui.error(e);
    }
  }
}

module.exports = { menuPagos };
