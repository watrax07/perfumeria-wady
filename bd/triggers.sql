USE perfumeria;

-- triggers
DELIMITER //

CREATE TRIGGER trg_entrada_validar
BEFORE INSERT ON entrada_mercancia
FOR EACH ROW
BEGIN
  IF NEW.cantidad IS NULL OR NEW.cantidad <= 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'La cantidad recibida debe ser mayor que cero';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM producto WHERE id_producto = NEW.id_producto AND activo = 1) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El producto no existe o está desactivado';
  END IF;
END//

CREATE TRIGGER trg_entrada_sumar_existencia
AFTER INSERT ON entrada_mercancia
FOR EACH ROW
BEGIN
  UPDATE producto SET existencia = existencia + NEW.cantidad
   WHERE id_producto = NEW.id_producto;
END//

CREATE TRIGGER trg_pago_validar
BEFORE INSERT ON pago
FOR EACH ROW
BEGIN
  DECLARE v_estado VARCHAR(20);
  SET v_estado = (SELECT estado FROM venta WHERE id_venta = NEW.id_venta);

  IF v_estado IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'La venta no existe';
  ELSEIF v_estado = 'PAGADA' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'La venta ya tiene un pago registrado';
  ELSEIF v_estado <> 'CONFIRMADA' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Solo se pueden pagar ventas confirmadas';
  END IF;

  IF NEW.importe IS NULL OR NEW.importe <> fn_total_venta(NEW.id_venta) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El importe debe ser igual al total de la venta';
  END IF;
END//

CREATE TRIGGER trg_pago_marcar_venta
AFTER INSERT ON pago
FOR EACH ROW
BEGIN
  UPDATE venta SET estado = 'PAGADA' WHERE id_venta = NEW.id_venta;
END//

DELIMITER ;
