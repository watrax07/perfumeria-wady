USE perfumeria;

-- vistas
CREATE VIEW vw_productos AS
SELECT p.id_producto, p.marca, p.nombre, p.presentacion, c.nombre AS categoria,
       p.familia, p.genero, p.precio, p.existencia,
       IF(p.activo = 1, 'Activo', 'Inactivo') AS estado
FROM producto p
JOIN categoria c ON c.id_categoria = p.id_categoria;

CREATE VIEW vw_existencias AS
SELECT p.id_producto, CONCAT(p.marca, ' ', p.nombre) AS producto,
       p.presentacion, p.existencia,
       IF(p.activo = 1, 'Activo', 'Inactivo') AS estado
FROM producto p;

CREATE VIEW vw_entradas AS
SELECT e.id_entrada, e.fecha,
       CONCAT(p.marca, ' ', p.nombre, ' ', p.presentacion) AS producto,
       e.cantidad, e.nota
FROM entrada_mercancia e
JOIN producto p ON p.id_producto = e.id_producto;

CREATE VIEW vw_ventas AS
SELECT v.id_venta AS folio, v.fecha, v.id_cliente,
       IFNULL(c.nombre, 'Mostrador') AS cliente,
       v.estado,
       fn_total_venta(v.id_venta) AS total,
       CASE v.estado WHEN 'PAGADA' THEN 'Pagada'
                     WHEN 'CONFIRMADA' THEN 'Pendiente de cobro'
                     ELSE 'En captura' END AS cobro,
       pg.metodo AS metodo_pago, pg.fecha AS fecha_pago
FROM venta v
LEFT JOIN cliente c ON c.id_cliente = v.id_cliente
LEFT JOIN pago pg   ON pg.id_venta  = v.id_venta;

CREATE VIEW vw_detalle_venta AS
SELECT d.id_venta AS folio, v.estado, d.id_producto,
       COALESCE(d.descripcion, CONCAT(p.marca, ' ', p.nombre, ' ', p.presentacion)) AS producto,
       d.cantidad, d.precio_unitario,
       d.cantidad * d.precio_unitario AS importe
FROM detalle_venta d
JOIN venta v    ON v.id_venta    = d.id_venta
JOIN producto p ON p.id_producto = d.id_producto;

CREATE VIEW vw_productos_vendidos AS
SELECT DATE(v.fecha) AS dia, d.id_producto, d.descripcion AS producto,
       d.cantidad, d.cantidad * d.precio_unitario AS importe
FROM detalle_venta d
JOIN venta v ON v.id_venta = d.id_venta
WHERE v.estado IN ('CONFIRMADA', 'PAGADA');

CREATE VIEW vw_ingresos_diarios AS
SELECT DATE(fecha) AS dia, COUNT(*) AS pagos, SUM(importe) AS ingresos
FROM pago
GROUP BY DATE(fecha);
