// versión web del programa (servidor local)
// usa la misma conexión, vistas y procedimientos que la consola
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const db = require('./db');

const PAGINA = path.join(__dirname, '..', 'web', 'index.html');
const PUERTO = Number(process.env.WEB_PORT) || 3000;
const METODOS_PAGO = ['EFECTIVO', 'TARJETA', 'TRANSFERENCIA'];
const GENEROS = ['Dama', 'Caballero', 'Unisex'];
const ESTADOS_VENTA = ['EN CAPTURA', 'CONFIRMADA', 'PAGADA'];

let servidor = null;
let puertoActual = null;

// error para mostrarle al usuario
class ErrorUsuario extends Error {
  constructor(mensaje, status = 400) {
    super(mensaje);
    this.status = status;
  }
}

// validaciones
const vacio = v => v === undefined || v === null || String(v).trim() === '';

// convierte a entero
function entero(v, nombre, { opcional = false } = {}) {
  if (vacio(v)) {
    if (opcional) return null;
    throw new ErrorUsuario(`${nombre} es obligatorio`);
  }
  const n = Number(v);
  if (!Number.isInteger(n)) throw new ErrorUsuario(`${nombre} debe ser un número entero`);
  return n;
}

// convierte a número con decimales
function decimal(v, nombre) {
  if (vacio(v)) throw new ErrorUsuario(`${nombre} es obligatorio`);
  const n = Number(v);
  if (!Number.isFinite(n)) throw new ErrorUsuario(`${nombre} debe ser un número válido`);
  return n;
}

// revisa el formato de la fecha
function fecha(v, nombre) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v || '')) throw new ErrorUsuario(`${nombre}: usa el formato AAAA-MM-DD`);
  return v;
}

// quita espacios
function texto(v) {
  return vacio(v) ? '' : String(v).trim();
}

// revisa que el valor esté en la lista
function deLista(v, lista, nombre, { opcional = false } = {}) {
  if (vacio(v) && opcional) return null;
  if (!lista.includes(v)) throw new ErrorUsuario(`${nombre} no es válido`);
  return v;
}

// fecha de hoy
function hoy() {
  return new Date().toLocaleDateString('sv-SE');
}

// fecha de hace n días
function haceDias(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toLocaleDateString('sv-SE');
}

// rutas de la api
// cada ruta es [método, url, función]
const rutas = [
  // datos para la pantalla de inicio
  ['GET', /^\/api\/resumen$/, async () => {
    const d = hoy();
    const [ing] = await db.consultar('SELECT fn_ingresos_periodo(?, ?) AS ingresos', [d, d]);
    const [ventas] = await db.consultar(
      "SELECT COUNT(*) AS n FROM vw_ventas WHERE DATE(fecha) = ? AND estado IN ('CONFIRMADA', 'PAGADA')", [d]
    );
    const [pend] = await db.consultar(
      "SELECT COUNT(*) AS n, IFNULL(SUM(total), 0) AS total FROM vw_ventas WHERE estado = 'CONFIRMADA'"
    );
    const [capt] = await db.consultar("SELECT COUNT(*) AS n FROM vw_ventas WHERE estado = 'EN CAPTURA'");
    const bajas = await db.consultar(
      "SELECT * FROM vw_existencias WHERE estado = 'Activo' AND existencia <= 3 ORDER BY existencia, producto"
    );
    const top = await db.consultar(
      `SELECT producto, SUM(cantidad) AS unidades, SUM(importe) AS importe
       FROM vw_productos_vendidos WHERE dia BETWEEN ? AND ?
       GROUP BY id_producto, producto ORDER BY unidades DESC LIMIT 5`,
      [haceDias(30), d]
    );
    return {
      ingresosHoy: ing.ingresos,
      ventasHoy: ventas.n,
      pendientes: pend,
      enCaptura: capt.n,
      bajas,
      top
    };
  }],

  // categorías
  ['GET', /^\/api\/categorias$/, async () =>
    db.consultar("SELECT id_categoria, nombre, IF(activo = 1, 'Activa', 'Inactiva') AS estado FROM categoria ORDER BY nombre")
  ],
  ['POST', /^\/api\/categorias$/, async (p, b) => {
    await db.llamar('sp_categoria_insertar', [texto(b.nombre)]);
  }],
  ['PUT', /^\/api\/categorias\/(\d+)$/, async ([id], b) => {
    await db.llamar('sp_categoria_actualizar', [Number(id), texto(b.nombre)]);
  }],
  ['POST', /^\/api\/categorias\/(\d+)\/estado$/, async ([id], b) => {
    await db.llamar('sp_categoria_cambiar_estado', [Number(id), b.activo ? 1 : 0]);
  }],

  // productos
  ['GET', /^\/api\/productos$/, async (p, b, q) => {
    const t = `%${q.get('q') || ''}%`;
    const soloActivos = q.get('activos') === '1';
    return db.consultar(
      `SELECT * FROM vw_productos
       WHERE (marca LIKE ? OR nombre LIKE ? OR categoria LIKE ? OR presentacion LIKE ?)
         AND (? = 0 OR estado = 'Activo')
       ORDER BY marca, nombre, presentacion`,
      [t, t, t, t, soloActivos ? 1 : 0]
    );
  }],
  ['GET', /^\/api\/productos\/(\d+)$/, async ([id]) => {
    const [prod] = await db.consultar('SELECT * FROM producto WHERE id_producto = ?', [Number(id)]);
    if (!prod) throw new ErrorUsuario('El producto no existe', 404);
    return prod;
  }],
  ['POST', /^\/api\/productos$/, async (p, b) => {
    await db.llamar('sp_producto_insertar', datosProducto(b));
  }],
  ['PUT', /^\/api\/productos\/(\d+)$/, async ([id], b) => {
    await db.llamar('sp_producto_actualizar', [Number(id), ...datosProducto(b)]);
  }],
  ['POST', /^\/api\/productos\/(\d+)\/estado$/, async ([id], b) => {
    await db.llamar('sp_producto_cambiar_estado', [Number(id), b.activo ? 1 : 0]);
  }],

  // clientes
  ['GET', /^\/api\/clientes$/, async (p, b, q) =>
    db.consultar('SELECT * FROM cliente WHERE nombre LIKE ? ORDER BY nombre', [`%${q.get('q') || ''}%`])
  ],
  ['POST', /^\/api\/clientes$/, async (p, b) => {
    await db.llamar('sp_cliente_insertar', [texto(b.nombre), texto(b.telefono), texto(b.correo)]);
  }],
  ['PUT', /^\/api\/clientes\/(\d+)$/, async ([id], b) => {
    await db.llamar('sp_cliente_actualizar', [Number(id), texto(b.nombre), texto(b.telefono), texto(b.correo)]);
  }],
  ['GET', /^\/api\/clientes\/(\d+)\/ventas$/, async ([id]) =>
    db.consultar('SELECT * FROM vw_ventas WHERE id_cliente = ? ORDER BY fecha DESC', [Number(id)])
  ],

  // entradas y existencias
  ['GET', /^\/api\/existencias$/, async () =>
    db.consultar('SELECT * FROM vw_existencias ORDER BY producto, presentacion')
  ],
  ['GET', /^\/api\/entradas$/, async () =>
    db.consultar('SELECT * FROM vw_entradas ORDER BY fecha DESC, id_entrada DESC')
  ],
  ['POST', /^\/api\/entradas$/, async (p, b) => {
    const idProducto = entero(b.id_producto, 'El producto');
    // el trigger suma la existencia
    await db.llamar('sp_entrada_insertar', [idProducto, entero(b.cantidad, 'La cantidad'), texto(b.nota)]);
    const [fila] = await db.consultar('SELECT * FROM vw_existencias WHERE id_producto = ?', [idProducto]);
    return fila;
  }],

  // ventas
  ['GET', /^\/api\/ventas$/, async (p, b, q) => {
    // se arma el where con los filtros que lleguen
    const cond = [];
    const params = [];
    if (q.get('fecha')) { cond.push('DATE(fecha) = ?'); params.push(fecha(q.get('fecha'), 'Fecha')); }
    if (q.get('estado')) { cond.push('estado = ?'); params.push(deLista(q.get('estado'), ESTADOS_VENTA, 'Estado')); }
    if (q.get('folio')) { cond.push('folio = ?'); params.push(entero(q.get('folio'), 'Folio')); }
    if (q.get('cliente')) { cond.push('cliente LIKE ?'); params.push(`%${q.get('cliente')}%`); }
    const where = cond.length ? `WHERE ${cond.join(' AND ')}` : '';
    return db.consultar(`SELECT * FROM vw_ventas ${where} ORDER BY fecha DESC, folio DESC`, params);
  }],
  ['POST', /^\/api\/ventas$/, async (p, b) => {
    const resultado = await db.llamar('sp_venta_crear', [entero(b.id_cliente, 'Cliente', { opcional: true })]);
    return { folio: resultado[0][0].folio };
  }],
  ['GET', /^\/api\/ventas\/(\d+)$/, async ([folio]) => {
    const [venta] = await db.consultar('SELECT * FROM vw_ventas WHERE folio = ?', [Number(folio)]);
    if (!venta) throw new ErrorUsuario('No existe esa venta', 404);
    const detalle = await db.consultar(
      'SELECT id_producto, producto, cantidad, precio_unitario, importe FROM vw_detalle_venta WHERE folio = ?',
      [Number(folio)]
    );
    return { venta, detalle };
  }],
  ['POST', /^\/api\/ventas\/(\d+)\/productos$/, async ([folio], b) => {
    await db.llamar('sp_venta_agregar_producto', [
      Number(folio), entero(b.id_producto, 'El producto'), entero(b.cantidad, 'La cantidad')
    ]);
  }],
  ['DELETE', /^\/api\/ventas\/(\d+)\/productos\/(\d+)$/, async ([folio, idProducto]) => {
    await db.llamar('sp_venta_quitar_producto', [Number(folio), Number(idProducto)]);
  }],
  ['POST', /^\/api\/ventas\/(\d+)\/confirmar$/, async ([folio]) => {
    // si falta producto no se confirma nada
    await db.llamar('sp_venta_confirmar', [Number(folio)]);
  }],

  // pagos
  ['POST', /^\/api\/ventas\/(\d+)\/pago$/, async ([folio], b) => {
    // el trigger revisa el pago
    await db.llamar('sp_pago_registrar', [
      Number(folio), decimal(b.importe, 'El importe'), deLista(b.metodo, METODOS_PAGO, 'El método de pago')
    ]);
  }],
  ['GET', /^\/api\/pagos$/, async () => ({
    pendientes: await db.consultar(
      "SELECT folio, fecha, cliente, total FROM vw_ventas WHERE estado = 'CONFIRMADA' ORDER BY fecha"
    ),
    recientes: await db.consultar(
      "SELECT folio, cliente, total, metodo_pago, fecha_pago FROM vw_ventas WHERE estado = 'PAGADA' ORDER BY fecha_pago DESC LIMIT 15"
    )
  })],

  // informes
  ['GET', /^\/api\/informes$/, async (p, b, q) => {
    const desde = fecha(q.get('desde'), 'Desde');
    const hasta = fecha(q.get('hasta'), 'Hasta');
    const [tot] = await db.consultar('SELECT fn_ingresos_periodo(?, ?) AS total', [desde, hasta]);
    return {
      total: tot.total,
      dias: await db.consultar(
        'SELECT * FROM vw_ingresos_diarios WHERE dia BETWEEN ? AND ? ORDER BY dia', [desde, hasta]
      ),
      masVendidos: await db.consultar(
        `SELECT producto, SUM(cantidad) AS unidades, SUM(importe) AS importe
         FROM vw_productos_vendidos WHERE dia BETWEEN ? AND ?
         GROUP BY id_producto, producto ORDER BY unidades DESC LIMIT 10`,
        [desde, hasta]
      ),
      ventas: await db.consultar(
        'SELECT * FROM vw_ventas WHERE DATE(fecha) BETWEEN ? AND ? ORDER BY fecha DESC', [desde, hasta]
      )
    };
  }],
  ['GET', /^\/api\/informes\/total-venta\/(\d+)$/, async ([folio]) => {
    const [r] = await db.consultar('SELECT fn_total_venta(?) AS total', [Number(folio)]);
    return r;
  }]
];

// parámetros para los procedimientos de producto
function datosProducto(b) {
  return [
    texto(b.marca), texto(b.nombre), texto(b.presentacion),
    entero(b.id_categoria, 'La categoría'), decimal(b.precio, 'El precio'),
    texto(b.familia) || null, deLista(b.genero, GENEROS, 'El género', { opcional: true })
  ];
}

// servidor
function enviar(res, status, datos) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(datos));
}

// lee el cuerpo de la petición
function leerJSON(req) {
  return new Promise((resolve, reject) => {
    let cuerpo = '';
    req.on('data', parte => {
      cuerpo += parte;
      if (cuerpo.length > 100000) reject(new ErrorUsuario('Datos demasiado grandes', 413));
    });
    req.on('end', () => {
      try {
        resolve(cuerpo ? JSON.parse(cuerpo) : {});
      } catch {
        reject(new ErrorUsuario('Datos con formato incorrecto'));
      }
    });
    req.on('error', reject);
  });
}

// solo acepta peticiones a localhost
function hostValido(host) {
  return [`localhost:${puertoActual}`, `127.0.0.1:${puertoActual}`].includes(host);
}

// atiende cada petición
async function atender(req, res) {
  try {
    if (!hostValido(req.headers.host)) return enviar(res, 403, { error: 'Acceso no permitido' });
    const url = new URL(req.url, `http://${req.headers.host}`);

    if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      return fs.createReadStream(PAGINA).pipe(res);
    }
    if (!url.pathname.startsWith('/api/')) return enviar(res, 404, { error: 'No encontrado' });

    // para guardar tiene que venir en JSON
    if (['POST', 'PUT'].includes(req.method) &&
        !(req.headers['content-type'] || '').startsWith('application/json')) {
      return enviar(res, 415, { error: 'Formato no permitido' });
    }

    for (const [metodo, patron, accion] of rutas) {
      if (metodo !== req.method) continue;
      const m = url.pathname.match(patron);
      if (!m) continue;
      const cuerpo = req.method === 'GET' || req.method === 'DELETE' ? {} : await leerJSON(req);
      const datos = await accion(m.slice(1), cuerpo, url.searchParams);
      return enviar(res, 200, datos ?? { ok: true });
    }
    enviar(res, 404, { error: 'Ruta no encontrada' });
  } catch (e) {
    if (e instanceof ErrorUsuario) return enviar(res, e.status, { error: e.message });
    // mensaje de error de MySQL
    if (e.sqlMessage) return enviar(res, 400, { error: e.sqlMessage });
    enviar(res, 500, { error: `Error interno: ${e.message}` });
  }
}

// abre el navegador
function abrirNavegador(url) {
  const [cmd, args] =
    process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] :
    process.platform === 'darwin' ? ['open', [url]] :
    ['xdg-open', [url]];
  try {
    spawn(cmd, args, { detached: true, stdio: 'ignore' }).unref();
  } catch {
    // si falla, la dirección ya sale en la consola
  }
}

// pone a escuchar el servidor
function escuchar(puerto) {
  return new Promise((resolve, reject) => {
    const s = http.createServer(atender);
    s.once('error', reject);
    s.listen(puerto, '127.0.0.1', () => resolve(s));
  });
}

// arranca el servidor y abre el navegador
async function iniciarWeb() {
  if (!servidor) {
    try {
      servidor = await escuchar(PUERTO);
    } catch (e) {
      if (e.code !== 'EADDRINUSE') throw e;
      servidor = await escuchar(0); // si está ocupado usa otro puerto
    }
    puertoActual = servidor.address().port;
  }
  const url = `http://localhost:${puertoActual}/`;
  abrirNavegador(url);
  return url;
}

// apaga el servidor
async function detenerWeb() {
  if (!servidor) return;
  servidor.closeAllConnections();
  await new Promise(resolve => servidor.close(resolve));
  servidor = null;
}

module.exports = { iniciarWeb, detenerWeb };
