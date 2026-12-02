USE perfumeria;

-- funciones almacenadas
DELIMITER //

CREATE FUNCTION fn_total_venta(p_id_venta INT) RETURNS DECIMAL(10,2)
READS SQL DATA
BEGIN
  RETURN (SELECT IFNULL(SUM(cantidad * precio_unitario), 0)
          FROM detalle_venta WHERE id_venta = p_id_venta);
END//

CREATE FUNCTION fn_ingresos_periodo(p_desde DATE, p_hasta DATE) RETURNS DECIMAL(12,2)
READS SQL DATA
BEGIN
  RETURN (SELECT IFNULL(SUM(importe), 0)
          FROM pago WHERE DATE(fecha) BETWEEN p_desde AND p_hasta);
END//

DELIMITER ;
