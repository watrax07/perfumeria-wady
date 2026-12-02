// funciones para pedir datos y mostrar resultados en la consola
const readline = require('readline/promises');

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

// pide un texto, con Enter se queda el valor actual
async function texto(mensaje, actual = '') {
  const extra = actual !== '' && actual !== null ? ` [${actual}]` : '';
  const respuesta = (await rl.question(`${mensaje}${extra}: `)).trim();
  return respuesta === '' ? (actual ?? '') : respuesta;
}

// pide un número entero
async function entero(mensaje, { actual = null, opcional = false } = {}) {
  while (true) {
    const t = await texto(mensaje, actual ?? '');
    if (t === '' && opcional) return null;
    const n = Number(t);
    if (t !== '' && Number.isInteger(n)) return n;
    console.log('  Escribe un número entero.');
  }
}

// pide un número con decimales
async function decimal(mensaje, actual = null) {
  while (true) {
    const t = await texto(mensaje, actual ?? '');
    const n = Number(t);
    if (t !== '' && Number.isFinite(n)) return n;
    console.log('  Escribe un número válido, por ejemplo 1250.50');
  }
}

// fecha de hoy (AAAA-MM-DD)
function hoy() {
  return new Date().toLocaleDateString('sv-SE');
}

// pide una fecha
async function fecha(mensaje, defecto = hoy()) {
  while (true) {
    const t = await texto(`${mensaje} (AAAA-MM-DD)`, defecto);
    if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return t;
    console.log('  Formato incorrecto. Ejemplo: 2026-12-01');
  }
}

// muestra un menú y regresa la opción
async function menu(titulo, opciones) {
  console.log(`\n===== ${titulo} =====`);
  for (const [clave, descripcion] of opciones) console.log(`  ${clave}) ${descripcion}`);
  return (await rl.question('Opción: ')).trim();
}

// elegir una opción de una lista
async function elegir(mensaje, valores, { opcional = false } = {}) {
  valores.forEach((v, i) => console.log(`  ${i + 1}) ${v}`));
  while (true) {
    const t = (await rl.question(`${mensaje}${opcional ? ' (Enter = ninguno)' : ''}: `)).trim();
    if (t === '' && opcional) return null;
    const i = Number(t) - 1;
    if (valores[i]) return valores[i];
    console.log('  Opción no válida.');
  }
}

// imprime los resultados como tabla
function mostrar(filas) {
  if (!filas || filas.length === 0) console.log('  (sin resultados)');
  else console.table(filas);
}

// mensaje cuando todo salió bien
function ok(mensaje) {
  console.log(`\n[OK] ${mensaje}`);
}

// muestra el error que mandó MySQL
function error(e) {
  console.log(`\n[ERROR] No se pudo completar la operación: ${e.sqlMessage || e.message}`);
}

// cierra la lectura del teclado
function cerrar() {
  rl.close();
}

module.exports = { texto, entero, decimal, fecha, hoy, menu, elegir, mostrar, ok, error, cerrar };
