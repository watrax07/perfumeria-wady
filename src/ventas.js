// menú de ventas
const db = require('./db');
const ui = require('./ui');
const { buscarProductos } = require('./catalogo');

// muestra una venta con sus productos
async function mostrarVenta(folio) {
  const [venta] = await db.consultar('SELECT * FROM vw_ventas WHERE folio = ?', [folio]);
  if (!venta) {
    console.log('  No existe esa venta.');
    return null;
  }
  console.log(`\nFolio ${venta.folio} | ${venta.fecha} | Cliente: ${venta.cliente} | Estado: ${venta.estado} (${venta.cobro})`);
  ui.mostrar(await db.consultar(
    'SELECT id_producto, producto, cantidad, precio_unitario, importe FROM vw_detalle_venta WHERE folio = ?',
    [folio]
  ));
  console.log(`  TOTAL: $${venta.total}`);
  if (venta.metodo_pago) console.log(`  Pago: ${venta.metodo_pago} el ${venta.fecha_pago}`);
  return venta;
}

// captura de la venta (agregar, quitar, confirmar)
async function capturarVenta(folio) {
  while (true) {
    const venta = await mostrarVenta(folio);
    if (!venta) return;
    if (venta.estado !== 'EN CAPTURA') {
      console.log('  Esta venta ya está confirmada; no se puede modificar.');
      return;
    }
    const op = await ui.menu(`VENTA ${folio} (EN CAPTURA)`, [
      ['1', 'Agregar producto / cambiar cantidad'],
      ['2', 'Quitar producto'],
      ['3', 'Buscar productos'],
      ['4', 'CONFIRMAR venta'],
      ['0', 'Salir (la venta queda en captura)']
    ]);
    try {
      switch (op) {
        case '1': {
          const idProducto = await ui.entero('Id del producto');
          const cantidad = await ui.entero('Cantidad');
          await db.llamar('sp_venta_agregar_producto', [folio, idProducto, cantidad]);
          ui.ok('Producto agregado.');
          break;
        }
        case '2': {
          const idProducto = await ui.entero('Id del producto a quitar');
          await db.llamar('sp_venta_quitar_producto', [folio, idProducto]);
          ui.ok('Producto quitado.');
          break;
        }
        case '3': await buscarProductos(); break;
        case '4':
          // si falta producto no se confirma nada
          await db.llamar('sp_venta_confirmar', [folio]);
          ui.ok('Venta confirmada. Ya puedes registrar el pago.');
          await mostrarVenta(folio);
          return;
        case '0': return;
        default: console.log('  Opción no válida.');
      }
    } catch (e) {
      ui.error(e);
    }
  }
}

// crea una venta
async function nuevaVenta() {
  const idCliente = await ui.entero('Id del cliente (Enter = venta de mostrador)', { opcional: true });
  const resultado = await db.llamar('sp_venta_crear', [idCliente]);
  const folio = resultado[0][0].folio; // folio de la venta nueva
  ui.ok(`Venta creada con folio ${folio}.`);
  await capturarVenta(folio);
}

// seguir una venta que quedó en captura
async function continuarVenta() {
  ui.mostrar(await db.consultar("SELECT folio, fecha, cliente, total FROM vw_ventas WHERE estado = 'EN CAPTURA'"));
  const folio = await ui.entero('Folio de la venta');
  await capturarVenta(folio);
}

// ver una venta por folio
async function verDetalle() {
  const folio = await ui.entero('Folio de la venta');
  await mostrarVenta(folio);
}

// buscar ventas
async function buscarVentas() {
  const criterio = await ui.elegir('Buscar por', ['Fecha', 'Estado', 'Folio', 'Cliente']);
  let filas;
  if (criterio === 'Fecha') {
    const f = await ui.fecha('Fecha');
    filas = await db.consultar('SELECT * FROM vw_ventas WHERE DATE(fecha) = ? ORDER BY fecha', [f]);
  } else if (criterio === 'Estado') {
    const estado = await ui.elegir('Estado', ['EN CAPTURA', 'CONFIRMADA', 'PAGADA']);
    filas = await db.consultar('SELECT * FROM vw_ventas WHERE estado = ? ORDER BY fecha', [estado]);
  } else if (criterio === 'Folio') {
    const folio = await ui.entero('Folio');
    filas = await db.consultar('SELECT * FROM vw_ventas WHERE folio = ?', [folio]);
  } else {
    const nombre = await ui.texto('Nombre del cliente');
    filas = await db.consultar('SELECT * FROM vw_ventas WHERE cliente LIKE ? ORDER BY fecha', [`%${nombre}%`]);
  }
  ui.mostrar(filas);
}

// submenú de ventas
async function menuVentas() {
  while (true) {
    const op = await ui.menu('VENTAS', [
      ['1', 'Nueva venta'],
      ['2', 'Continuar una venta en captura'],
      ['3', 'Ver detalle de una venta'],
      ['4', 'Buscar ventas (fecha, estado, folio, cliente)'],
      ['0', 'Volver']
    ]);
    try {
      switch (op) {
        case '1': await nuevaVenta(); break;
        case '2': await continuarVenta(); break;
        case '3': await verDetalle(); break;
        case '4': await buscarVentas(); break;
        case '0': return;
        default: console.log('  Opción no válida.');
      }
    } catch (e) {
      ui.error(e);
    }
  }
}

module.exports = { menuVentas, mostrarVenta };
