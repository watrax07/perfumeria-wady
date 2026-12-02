// conexión a la base de datos (los datos salen del archivo .env)
const mysql = require('mysql2/promise');

const { DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD } = process.env;

if (!DB_USER || !DB_PASSWORD || !DB_NAME) {
  console.error('Falta la configuración. Copia .env.example como .env y llénalo.');
  process.exit(1);
}

// el programa no puede entrar como root
if (DB_USER.toLowerCase() === 'root') {
  console.error('Por seguridad el programa no se conecta como root. Usa el usuario de la aplicación.');
  process.exit(1);
}

const host = DB_HOST || 'localhost';

// necesario en MySQL 8 cuando el servidor está en la misma compu
const esLocal = ['localhost', '127.0.0.1', '::1'].includes(host);

const pool = mysql.createPool({
  host,
  port: Number(DB_PORT) || 3306,
  database: DB_NAME,
  user: DB_USER,
  password: DB_PASSWORD,
  allowPublicKeyRetrieval: esLocal,
  charset: 'UTF8MB4_0900_AI_CI', // misma colación que la base
  dateStrings: true // fechas como texto
});

// hace una consulta con parámetros (?)
async function consultar(sql, params = []) {
  const [filas] = await pool.execute(sql, params);
  return filas;
}

// llama a un procedimiento almacenado
async function llamar(procedimiento, params = []) {
  const signos = params.map(() => '?').join(', ');
  const [resultado] = await pool.execute(`CALL ${procedimiento}(${signos})`, params);
  return resultado;
}

// cierra la conexión
async function cerrar() {
  await pool.end();
}

module.exports = { consultar, llamar, cerrar };
