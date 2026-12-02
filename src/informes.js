// consultas e informes
const db = require('./db');
const ui = require('./ui');
const { verExistencias } = require('./entradas');

// ventas de un día
async function ventasDelDia() {
  const dia = await ui.fecha('Día');
  ui.mostrar(await db.consultar('SELECT * FROM vw_ventas WHERE DATE(fecha) = ? ORDER BY fecha', [dia]));
}

// ingresos de un día (fn_ingresos_periodo)
async function ingresosDia() {
  const dia = await ui.fecha('Día');
  const [r] = await db.consultar('SELECT fn_ingresos_periodo(?, ?) AS ingresos', [dia, dia]);
  console.log(`\n  Ingresos del ${dia}: $${r.ingresos}`);
}

// ingresos entre dos fechas
async function ingresosPeriodo() {
  const desde = await ui.fecha('Desde');
  const hasta = await ui.fecha('Hasta');
  ui.mostrar(await db.consultar(
    'SELECT * FROM vw_ingresos_diarios WHERE dia BETWEEN ? AND ? ORDER BY dia', [desde, hasta]
  ));
  const [r] = await db.consultar('SELECT fn_ingresos_periodo(?, ?) AS total', [desde, hasta]);
  console.log(`  TOTAL del ${desde} al ${hasta}: $${r.total}`);
}

// productos más vendidos
async function masVendidos() {
  const desde = await ui.fecha('Desde');
  const hasta = await ui.fecha('Hasta');
  ui.mostrar(await db.consultar(
    `SELECT producto, SUM(cantidad) AS unidades, SUM(importe) AS importe
     FROM vw_productos_vendidos
     WHERE dia BETWEEN ? AND ?
     GROUP BY id_producto, producto
     ORDER BY unidades DESC
     LIMIT 10`,
    [desde, hasta]
  ));
}

// total de una venta (fn_total_venta)
async function totalVenta() {
  const folio = await ui.entero('Folio de la venta');
  const [r] = await db.consultar('SELECT fn_total_venta(?) AS total', [folio]);
  console.log(`\n  Total de la venta ${folio}: $${r.total}`);
}

// submenú de informes
async function menuInformes() {
  while (true) {
    const op = await ui.menu('CONSULTAS E INFORMES', [
      ['1', 'Ventas de un día'],
      ['2', 'Ingresos de un día'],
      ['3', 'Ingresos por periodo'],
      ['4', 'Productos más vendidos en un periodo'],
      ['5', 'Existencias actuales'],
      ['6', 'Total de una venta'],
      ['0', 'Volver']
    ]);
    try {
      switch (op) {
        case '1': await ventasDelDia(); break;
        case '2': await ingresosDia(); break;
        case '3': await ingresosPeriodo(); break;
        case '4': await masVendidos(); break;
        case '5': await verExistencias(); break;
        case '6': await totalVenta(); break;
        case '0': return;
        default: console.log('  Opción no válida.');
      }
    } catch (e) {
      ui.error(e);
    }
  }
}

module.exports = { menuInformes };
