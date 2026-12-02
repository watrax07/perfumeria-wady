// menú de categorías y productos
const db = require('./db');
const ui = require('./ui');

const GENEROS = ['Dama', 'Caballero', 'Unisex'];

// muestra las categorías
async function listarCategorias() {
  const filas = await db.consultar(
    "SELECT id_categoria, nombre, IF(activo = 1, 'Activa', 'Inactiva') AS estado FROM categoria ORDER BY nombre"
  );
  ui.mostrar(filas);
}

// registra una categoría
async function nuevaCategoria() {
  const nombre = await ui.texto('Nombre de la categoría');
  await db.llamar('sp_categoria_insertar', [nombre]);
  ui.ok('Categoría registrada.');
}

// cambia el nombre de una categoría
async function modificarCategoria() {
  await listarCategorias();
  const id = await ui.entero('Id de la categoría a modificar');
  const nombre = await ui.texto('Nuevo nombre');
  await db.llamar('sp_categoria_actualizar', [id, nombre]);
  ui.ok('Categoría actualizada.');
}

// activa o desactiva una categoría
async function estadoCategoria() {
  await listarCategorias();
  const id = await ui.entero('Id de la categoría');
  const estado = await ui.elegir('Nuevo estado', ['Activar', 'Desactivar']);
  await db.llamar('sp_categoria_cambiar_estado', [id, estado === 'Activar' ? 1 : 0]);
  ui.ok(`Categoría ${estado === 'Activar' ? 'activada' : 'desactivada'}.`);
}

// muestra el catálogo
async function listarProductos() {
  ui.mostrar(await db.consultar('SELECT * FROM vw_productos ORDER BY marca, nombre, presentacion'));
}

// busca por marca, nombre, categoría o presentación
async function buscarProductos() {
  const t = await ui.texto('Texto a buscar (marca, nombre, categoría o presentación)');
  const patron = `%${t}%`;
  const filas = await db.consultar(
    `SELECT * FROM vw_productos
     WHERE marca LIKE ? OR nombre LIKE ? OR categoria LIKE ? OR presentacion LIKE ?
     ORDER BY marca, nombre, presentacion`,
    [patron, patron, patron, patron]
  );
  ui.mostrar(filas);
}

// pide los datos del producto (al modificar muestra los actuales)
async function pedirDatosProducto(actual = {}) {
  const marca = await ui.texto('Marca', actual.marca);
  const nombre = await ui.texto('Nombre o línea', actual.nombre);
  const presentacion = await ui.texto('Presentación (ej. 100 ml)', actual.presentacion);
  await listarCategorias();
  const idCategoria = await ui.entero('Id de la categoría', { actual: actual.id_categoria });
  const precio = await ui.decimal('Precio', actual.precio);
  const familia = await ui.texto('Familia aromática (opcional)', actual.familia);
  console.log(`Dirigido a (actual: ${actual.genero || 'ninguno'}):`);
  const genero = (await ui.elegir('Elige', GENEROS, { opcional: true })) ?? actual.genero ?? null;
  return [marca, nombre, presentacion, idCategoria, precio, familia || null, genero];
}

// registra un producto
async function nuevoProducto() {
  const datos = await pedirDatosProducto();
  await db.llamar('sp_producto_insertar', datos);
  ui.ok('Producto registrado.');
}

// modifica un producto (por ejemplo el precio)
async function modificarProducto() {
  const id = await ui.entero('Id del producto a modificar');
  const [actual] = await db.consultar('SELECT * FROM producto WHERE id_producto = ?', [id]);
  if (!actual) return console.log('  No existe ese producto.');
  console.log('Enter = conservar el valor actual');
  const datos = await pedirDatosProducto(actual);
  await db.llamar('sp_producto_actualizar', [id, ...datos]);
  ui.ok('Producto actualizado.');
}

// activa o desactiva un producto
async function estadoProducto() {
  const id = await ui.entero('Id del producto');
  const estado = await ui.elegir('Nuevo estado', ['Activar', 'Desactivar']);
  await db.llamar('sp_producto_cambiar_estado', [id, estado === 'Activar' ? 1 : 0]);
  ui.ok(`Producto ${estado === 'Activar' ? 'activado' : 'desactivado'}.`);
}

// submenú de catálogo
async function menuCatalogo() {
  while (true) {
    const op = await ui.menu('CATEGORÍAS Y PRODUCTOS', [
      ['1', 'Ver categorías'],
      ['2', 'Nueva categoría'],
      ['3', 'Modificar categoría'],
      ['4', 'Activar / desactivar categoría'],
      ['5', 'Ver catálogo de productos'],
      ['6', 'Buscar productos'],
      ['7', 'Nuevo producto'],
      ['8', 'Modificar producto (precio, datos)'],
      ['9', 'Activar / desactivar producto'],
      ['0', 'Volver']
    ]);
    try {
      switch (op) {
        case '1': await listarCategorias(); break;
        case '2': await nuevaCategoria(); break;
        case '3': await modificarCategoria(); break;
        case '4': await estadoCategoria(); break;
        case '5': await listarProductos(); break;
        case '6': await buscarProductos(); break;
        case '7': await nuevoProducto(); break;
        case '8': await modificarProducto(); break;
        case '9': await estadoProducto(); break;
        case '0': return;
        default: console.log('  Opción no válida.');
      }
    } catch (e) {
      ui.error(e);
    }
  }
}

module.exports = { menuCatalogo, buscarProductos };
