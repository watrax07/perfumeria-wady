// entradas de mercancía y existencias
const db = require('./db');
const ui = require('./ui');

// muestra las existencias
async function verExistencias() {
  ui.mostrar(await db.consultar('SELECT * FROM vw_existencias ORDER BY producto, presentacion'));
}

// registra mercancía que llegó
async function registrarEntrada() {
  await verExistencias();
  const idProducto = await ui.entero('Id del producto recibido');
  const cantidad = await ui.entero('Cantidad recibida');
  const nota = await ui.texto('Nota (opcional)');
  // el trigger suma la existencia
  await db.llamar('sp_entrada_insertar', [idProducto, cantidad, nota]);
  ui.ok('Entrada registrada. Existencia actualizada:');
  ui.mostrar(await db.consultar('SELECT * FROM vw_existencias WHERE id_producto = ?', [idProducto]));
}

// historial de entradas
async function historialEntradas() {
  ui.mostrar(await db.consultar('SELECT * FROM vw_entradas ORDER BY fecha DESC, id_entrada DESC'));
}

// submenú de entradas
async function menuEntradas() {
  while (true) {
    const op = await ui.menu('ENTRADAS DE MERCANCÍA Y EXISTENCIAS', [
      ['1', 'Registrar entrada de mercancía'],
      ['2', 'Historial de entradas'],
      ['3', 'Ver existencias'],
      ['0', 'Volver']
    ]);
    try {
      switch (op) {
        case '1': await registrarEntrada(); break;
        case '2': await historialEntradas(); break;
        case '3': await verExistencias(); break;
        case '0': return;
        default: console.log('  Opción no válida.');
      }
    } catch (e) {
      ui.error(e);
    }
  }
}

module.exports = { menuEntradas, verExistencias };
