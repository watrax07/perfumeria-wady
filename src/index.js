// archivo principal del programa
const db = require('./db');
const ui = require('./ui');
const { menuCatalogo } = require('./catalogo');
const { menuClientes } = require('./clientes');
const { menuEntradas } = require('./entradas');
const { menuVentas } = require('./ventas');
const { menuPagos } = require('./pagos');
const { menuInformes } = require('./informes');
const { iniciarWeb, detenerWeb } = require('./web');

// menú principal
async function main() {
  // probar la conexión
  try {
    const [r] = await db.consultar('SELECT CURRENT_USER() AS usuario');
    console.log(`Conectado a la base de datos como: ${r.usuario}`);
  } catch (e) {
    console.error(`No se pudo conectar a la base de datos: ${e.message}`);
    ui.cerrar();
    await db.cerrar();
    return;
  }

  console.log('\n*** PERFUMERÍA ESENCIA SELECTA ***');
  while (true) {
    const op = await ui.menu('MENÚ PRINCIPAL', [
      ['1', 'Categorías y productos'],
      ['2', 'Clientes'],
      ['3', 'Entradas de mercancía y existencias'],
      ['4', 'Ventas'],
      ['5', 'Pagos'],
      ['6', 'Consultas e informes'],
      ['7', 'Abrir versión web (navegador)'],
      ['0', 'Salir']
    ]);
    switch (op) {
      case '1': await menuCatalogo(); break;
      case '2': await menuClientes(); break;
      case '3': await menuEntradas(); break;
      case '4': await menuVentas(); break;
      case '5': await menuPagos(); break;
      case '6': await menuInformes(); break;
      case '7':
        try {
          const url = await iniciarWeb();
          ui.ok(`Versión web abierta en ${url}`);
          console.log('  Si no se abrió el navegador, copia esa dirección. Funciona mientras este programa siga abierto.');
        } catch (e) {
          ui.error(e);
        }
        break;
      case '0':
        console.log('¡Hasta luego!');
        ui.cerrar();
        await detenerWeb();
        await db.cerrar();
        return;
      default: console.log('  Opción no válida.');
    }
  }
}

main();
