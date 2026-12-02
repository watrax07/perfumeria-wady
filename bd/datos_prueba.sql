USE perfumeria;

-- datos de prueba
CALL sp_categoria_insertar('Perfumes');
CALL sp_categoria_insertar('Body mist');
CALL sp_categoria_insertar('Aromatizantes de ambiente');

CALL sp_producto_insertar('Carolina Herrera', 'Good Girl', '50 ml', 1, 2150.00, 'Oriental', 'Dama');
CALL sp_producto_insertar('Carolina Herrera', 'Good Girl', '80 ml', 1, 2890.00, 'Oriental', 'Dama');
CALL sp_producto_insertar('Dior', 'Sauvage EDT', '100 ml', 1, 2790.00, 'Aromática', 'Caballero');
CALL sp_producto_insertar('Dior', 'Sauvage EDT', '60 ml', 1, 2150.00, 'Aromática', 'Caballero');
CALL sp_producto_insertar('Calvin Klein', 'CK One', '100 ml', 1, 1150.00, 'Cítrica', 'Unisex');
CALL sp_producto_insertar('Victoria''s Secret', 'Bare Vanilla', '250 ml', 2, 490.00, 'Gourmand', 'Dama');
CALL sp_producto_insertar('Esencia Selecta', 'Lavanda Home', '250 ml', 3, 180.00, 'Herbal', NULL);
CALL sp_producto_insertar('Paco Rabanne', '1 Million', '100 ml', 1, 2650.00, 'Especiada', 'Caballero');

CALL sp_cliente_insertar('Ana López Ruiz', '5550000001', 'ana.ejemplo@correo.test');
CALL sp_cliente_insertar('Carlos Méndez Soto', '5550000002', NULL);
CALL sp_cliente_insertar('Lucía Torres Vega', NULL, 'lucia.ejemplo@correo.test');

CALL sp_entrada_insertar(1, 10, 'Pedido inicial');
CALL sp_entrada_insertar(2, 5,  'Pedido inicial');
CALL sp_entrada_insertar(3, 8,  'Pedido inicial');
CALL sp_entrada_insertar(4, 6,  'Pedido inicial');
CALL sp_entrada_insertar(5, 12, 'Pedido inicial');
CALL sp_entrada_insertar(6, 20, 'Pedido inicial');
CALL sp_entrada_insertar(7, 30, 'Pedido inicial');
CALL sp_entrada_insertar(8, 4,  'Pedido inicial');

CALL sp_venta_crear(1);
CALL sp_venta_agregar_producto(1, 1, 1);
CALL sp_venta_agregar_producto(1, 6, 2);
CALL sp_venta_confirmar(1);
CALL sp_pago_registrar(1, 3130.00, 'TARJETA');

CALL sp_venta_crear(NULL);
CALL sp_venta_agregar_producto(2, 3, 1);
CALL sp_venta_agregar_producto(2, 7, 3);
CALL sp_venta_confirmar(2);
CALL sp_pago_registrar(2, 3330.00, 'EFECTIVO');

CALL sp_venta_crear(2);
CALL sp_venta_agregar_producto(3, 5, 2);
CALL sp_venta_confirmar(3);

CALL sp_venta_crear(NULL);
CALL sp_venta_agregar_producto(4, 8, 1);

UPDATE venta SET fecha = NOW() - INTERVAL 2 DAY WHERE id_venta = 1;
UPDATE pago  SET fecha = NOW() - INTERVAL 2 DAY WHERE id_venta = 1;
UPDATE venta SET fecha = NOW() - INTERVAL 1 DAY WHERE id_venta = 2;
UPDATE pago  SET fecha = NOW() - INTERVAL 1 DAY WHERE id_venta = 2;
UPDATE entrada_mercancia SET fecha = NOW() - INTERVAL 3 DAY;

-- consultas de verificación
SHOW GRANTS FOR 'perfumeria_app'@'localhost';

SELECT fn_total_venta(1) AS v1_esperado_3130,
       fn_total_venta(2) AS v2_esperado_3330,
       fn_total_venta(3) AS v3_esperado_2300;

SELECT fn_ingresos_periodo(CURDATE() - INTERVAL 2 DAY, CURDATE() - INTERVAL 2 DAY) AS esperado_3130,
       fn_ingresos_periodo(CURDATE() - INTERVAL 1 DAY, CURDATE() - INTERVAL 1 DAY) AS esperado_3330,
       fn_ingresos_periodo(CURDATE(), CURDATE())                                   AS esperado_0,
       fn_ingresos_periodo(CURDATE() - INTERVAL 7 DAY, CURDATE())                  AS esperado_6460;

SELECT id_producto, producto, presentacion, existencia FROM vw_existencias ORDER BY id_producto;
