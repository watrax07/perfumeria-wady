USE perfumeria;

-- procedimientos almacenados
DELIMITER //

CREATE PROCEDURE sp_categoria_insertar(IN p_nombre VARCHAR(50))
BEGIN
  IF p_nombre IS NULL OR TRIM(p_nombre) = '' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El nombre de la categoría es obligatorio';
  END IF;
  IF EXISTS (SELECT 1 FROM categoria WHERE nombre = TRIM(p_nombre)) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Ya existe una categoría con ese nombre';
  END IF;
  INSERT INTO categoria(nombre) VALUES (TRIM(p_nombre));
END//

CREATE PROCEDURE sp_categoria_actualizar(IN p_id INT, IN p_nombre VARCHAR(50))
BEGIN
  IF NOT EXISTS (SELECT 1 FROM categoria WHERE id_categoria = p_id) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'La categoría no existe';
  END IF;
  IF p_nombre IS NULL OR TRIM(p_nombre) = '' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El nombre de la categoría es obligatorio';
  END IF;
  IF EXISTS (SELECT 1 FROM categoria WHERE nombre = TRIM(p_nombre) AND id_categoria <> p_id) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Ya existe una categoría con ese nombre';
  END IF;
  UPDATE categoria SET nombre = TRIM(p_nombre) WHERE id_categoria = p_id;
END//

CREATE PROCEDURE sp_categoria_cambiar_estado(IN p_id INT, IN p_activo TINYINT)
BEGIN
  IF NOT EXISTS (SELECT 1 FROM categoria WHERE id_categoria = p_id) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'La categoría no existe';
  END IF;
  UPDATE categoria SET activo = p_activo WHERE id_categoria = p_id;
END//

CREATE PROCEDURE sp_producto_validar(IN p_id INT, IN p_marca VARCHAR(50), IN p_nombre VARCHAR(80),
  IN p_presentacion VARCHAR(30), IN p_id_categoria INT, IN p_precio DECIMAL(10,2))
BEGIN
  IF p_marca IS NULL OR TRIM(p_marca) = '' OR p_nombre IS NULL OR TRIM(p_nombre) = ''
     OR p_presentacion IS NULL OR TRIM(p_presentacion) = '' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Marca, nombre y presentación son obligatorios';
  END IF;
  IF p_precio IS NULL OR p_precio < 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El precio es obligatorio y no puede ser negativo';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM categoria WHERE id_categoria = p_id_categoria AND activo = 1) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'La categoría no existe o está desactivada';
  END IF;
  IF EXISTS (SELECT 1 FROM producto
             WHERE marca = TRIM(p_marca) AND nombre = TRIM(p_nombre)
               AND presentacion = TRIM(p_presentacion)
               AND (p_id IS NULL OR id_producto <> p_id)) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Ya existe un producto con esa marca, nombre y presentación';
  END IF;
END//

CREATE PROCEDURE sp_producto_insertar(IN p_marca VARCHAR(50), IN p_nombre VARCHAR(80),
  IN p_presentacion VARCHAR(30), IN p_id_categoria INT, IN p_precio DECIMAL(10,2),
  IN p_familia VARCHAR(40), IN p_genero VARCHAR(10))
BEGIN
  CALL sp_producto_validar(NULL, p_marca, p_nombre, p_presentacion, p_id_categoria, p_precio);
  INSERT INTO producto(marca, nombre, presentacion, id_categoria, precio, familia, genero)
  VALUES (TRIM(p_marca), TRIM(p_nombre), TRIM(p_presentacion), p_id_categoria, p_precio,
          NULLIF(TRIM(p_familia), ''), NULLIF(p_genero, ''));
END//

CREATE PROCEDURE sp_producto_actualizar(IN p_id INT, IN p_marca VARCHAR(50), IN p_nombre VARCHAR(80),
  IN p_presentacion VARCHAR(30), IN p_id_categoria INT, IN p_precio DECIMAL(10,2),
  IN p_familia VARCHAR(40), IN p_genero VARCHAR(10))
BEGIN
  IF NOT EXISTS (SELECT 1 FROM producto WHERE id_producto = p_id) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El producto no existe';
  END IF;
  CALL sp_producto_validar(p_id, p_marca, p_nombre, p_presentacion, p_id_categoria, p_precio);
  UPDATE producto
     SET marca = TRIM(p_marca), nombre = TRIM(p_nombre), presentacion = TRIM(p_presentacion),
         id_categoria = p_id_categoria, precio = p_precio,
         familia = NULLIF(TRIM(p_familia), ''), genero = NULLIF(p_genero, '')
   WHERE id_producto = p_id;
END//

CREATE PROCEDURE sp_producto_cambiar_estado(IN p_id INT, IN p_activo TINYINT)
BEGIN
  IF NOT EXISTS (SELECT 1 FROM producto WHERE id_producto = p_id) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El producto no existe';
  END IF;
  UPDATE producto SET activo = p_activo WHERE id_producto = p_id;
END//

CREATE PROCEDURE sp_cliente_insertar(IN p_nombre VARCHAR(100), IN p_telefono VARCHAR(20),
  IN p_correo VARCHAR(100))
BEGIN
  IF p_nombre IS NULL OR TRIM(p_nombre) = '' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El nombre del cliente es obligatorio';
  END IF;
  INSERT INTO cliente(nombre, telefono, correo)
  VALUES (TRIM(p_nombre), NULLIF(TRIM(p_telefono), ''), NULLIF(TRIM(p_correo), ''));
END//

CREATE PROCEDURE sp_cliente_actualizar(IN p_id INT, IN p_nombre VARCHAR(100),
  IN p_telefono VARCHAR(20), IN p_correo VARCHAR(100))
BEGIN
  IF NOT EXISTS (SELECT 1 FROM cliente WHERE id_cliente = p_id) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El cliente no existe';
  END IF;
  IF p_nombre IS NULL OR TRIM(p_nombre) = '' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El nombre del cliente es obligatorio';
  END IF;
  UPDATE cliente
     SET nombre = TRIM(p_nombre), telefono = NULLIF(TRIM(p_telefono), ''),
         correo = NULLIF(TRIM(p_correo), '')
   WHERE id_cliente = p_id;
END//

CREATE PROCEDURE sp_entrada_insertar(IN p_id_producto INT, IN p_cantidad INT, IN p_nota VARCHAR(100))
BEGIN
  INSERT INTO entrada_mercancia(id_producto, cantidad, nota)
  VALUES (p_id_producto, p_cantidad, NULLIF(TRIM(p_nota), ''));
END//

CREATE PROCEDURE sp_venta_crear(IN p_id_cliente INT)
BEGIN
  IF p_id_cliente IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM cliente WHERE id_cliente = p_id_cliente) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El cliente no existe';
  END IF;
  INSERT INTO venta(id_cliente) VALUES (p_id_cliente);
  SELECT LAST_INSERT_ID() AS folio;
END//

CREATE PROCEDURE sp_venta_agregar_producto(IN p_id_venta INT, IN p_id_producto INT, IN p_cantidad INT)
BEGIN
  DECLARE v_estado VARCHAR(20);
  SET v_estado = (SELECT estado FROM venta WHERE id_venta = p_id_venta);
  IF v_estado IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'La venta no existe';
  END IF;
  IF v_estado <> 'EN CAPTURA' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'La venta ya fue confirmada y no se puede modificar';
  END IF;
  IF p_cantidad IS NULL OR p_cantidad <= 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'La cantidad debe ser mayor que cero';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM producto WHERE id_producto = p_id_producto AND activo = 1) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El producto no existe o está desactivado';
  END IF;

  IF EXISTS (SELECT 1 FROM detalle_venta WHERE id_venta = p_id_venta AND id_producto = p_id_producto) THEN
    UPDATE detalle_venta SET cantidad = p_cantidad
     WHERE id_venta = p_id_venta AND id_producto = p_id_producto;
  ELSE
    INSERT INTO detalle_venta(id_venta, id_producto, cantidad, precio_unitario)
    SELECT p_id_venta, id_producto, p_cantidad, precio FROM producto WHERE id_producto = p_id_producto;
  END IF;
END//

CREATE PROCEDURE sp_venta_quitar_producto(IN p_id_venta INT, IN p_id_producto INT)
BEGIN
  IF NOT EXISTS (SELECT 1 FROM venta WHERE id_venta = p_id_venta AND estado = 'EN CAPTURA') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'La venta no existe o ya fue confirmada';
  END IF;
  DELETE FROM detalle_venta WHERE id_venta = p_id_venta AND id_producto = p_id_producto;
END//

CREATE PROCEDURE sp_venta_confirmar(IN p_id_venta INT)
BEGIN
  DECLARE v_estado VARCHAR(20);
  DECLARE v_msg VARCHAR(128);

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;

  SELECT estado INTO v_estado FROM venta WHERE id_venta = p_id_venta FOR UPDATE;
  IF v_estado IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'La venta no existe';
  END IF;
  IF v_estado <> 'EN CAPTURA' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'La venta ya estaba confirmada';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM detalle_venta WHERE id_venta = p_id_venta) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'No se puede confirmar una venta sin productos';
  END IF;

  SET v_msg = (SELECT LEFT(CONCAT('Producto desactivado: ', p.marca, ' ', p.nombre, ' ', p.presentacion), 128)
               FROM detalle_venta d JOIN producto p ON p.id_producto = d.id_producto
               WHERE d.id_venta = p_id_venta AND p.activo = 0
               LIMIT 1);
  IF v_msg IS NOT NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = v_msg;
  END IF;

  SET v_msg = (SELECT LEFT(CONCAT('Existencia insuficiente: ', p.marca, ' ', p.nombre, ' ',
                                  p.presentacion, ' (hay ', p.existencia, ', se piden ', d.cantidad, ')'), 128)
               FROM detalle_venta d JOIN producto p ON p.id_producto = d.id_producto
               WHERE d.id_venta = p_id_venta AND p.existencia < d.cantidad
               LIMIT 1);
  IF v_msg IS NOT NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = v_msg;
  END IF;

  UPDATE detalle_venta d JOIN producto p ON p.id_producto = d.id_producto
     SET d.precio_unitario = p.precio,
         d.descripcion = CONCAT(p.marca, ' ', p.nombre, ' ', p.presentacion)
   WHERE d.id_venta = p_id_venta;

  UPDATE producto p JOIN detalle_venta d ON d.id_producto = p.id_producto
     SET p.existencia = p.existencia - d.cantidad
   WHERE d.id_venta = p_id_venta;

  UPDATE venta SET estado = 'CONFIRMADA', fecha = NOW() WHERE id_venta = p_id_venta;

  COMMIT;
END//

CREATE PROCEDURE sp_pago_registrar(IN p_id_venta INT, IN p_importe DECIMAL(10,2), IN p_metodo VARCHAR(15))
BEGIN
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;
  INSERT INTO pago(id_venta, importe, metodo) VALUES (p_id_venta, p_importe, p_metodo);
  COMMIT;
END//

DELIMITER ;
