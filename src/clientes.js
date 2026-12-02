// menú de clientes
const db = require('./db');
const ui = require('./ui');

// lista de clientes
async function listarClientes() {
  ui.mostrar(await db.consultar('SELECT * FROM cliente ORDER BY nombre'));
}

// busca clientes por nombre
async function buscarCliente() {
  const t = await ui.texto('Nombre a buscar');
  ui.mostrar(await db.consultar('SELECT * FROM cliente WHERE nombre LIKE ? ORDER BY nombre', [`%${t}%`]));
}

// registra un cliente
async function nuevoCliente() {
  const nombre = await ui.texto('Nombre');
  const telefono = await ui.texto('Teléfono (opcional)');
  const correo = await ui.texto('Correo (opcional)');
  await db.llamar('sp_cliente_insertar', [nombre, telefono, correo]);
  ui.ok('Cliente registrado.');
}

// modifica un cliente
async function modificarCliente() {
  const id = await ui.entero('Id del cliente');
  const [actual] = await db.consultar('SELECT * FROM cliente WHERE id_cliente = ?', [id]);
  if (!actual) return console.log('  No existe ese cliente.');
  console.log('Enter = conservar el valor actual');
  const nombre = await ui.texto('Nombre', actual.nombre);
  const telefono = await ui.texto('Teléfono', actual.telefono);
  const correo = await ui.texto('Correo', actual.correo);
  await db.llamar('sp_cliente_actualizar', [id, nombre, telefono, correo]);
  ui.ok('Cliente actualizado.');
}

// compras de un cliente
async function historialCliente() {
  const id = await ui.entero('Id del cliente');
  ui.mostrar(await db.consultar('SELECT * FROM vw_ventas WHERE id_cliente = ? ORDER BY fecha DESC', [id]));
}

// submenú de clientes
async function menuClientes() {
  while (true) {
    const op = await ui.menu('CLIENTES', [
      ['1', 'Ver clientes'],
      ['2', 'Buscar cliente'],
      ['3', 'Nuevo cliente'],
      ['4', 'Modificar cliente'],
      ['5', 'Historial de compras de un cliente'],
      ['0', 'Volver']
    ]);
    try {
      switch (op) {
        case '1': await listarClientes(); break;
        case '2': await buscarCliente(); break;
        case '3': await nuevoCliente(); break;
        case '4': await modificarCliente(); break;
        case '5': await historialCliente(); break;
        case '0': return;
        default: console.log('  Opción no válida.');
      }
    } catch (e) {
      ui.error(e);
    }
  }
}

module.exports = { menuClientes };
