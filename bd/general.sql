-- base de datos y tablas
CREATE DATABASE perfumeria CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE perfumeria;

CREATE TABLE categoria (
  id_categoria INT AUTO_INCREMENT PRIMARY KEY,
  nombre       VARCHAR(50) NOT NULL UNIQUE,
  activo       TINYINT(1)  NOT NULL DEFAULT 1,
  CONSTRAINT chk_categoria_nombre CHECK (TRIM(nombre) <> '')
);

CREATE TABLE producto (
  id_producto  INT AUTO_INCREMENT PRIMARY KEY,
  marca        VARCHAR(50)   NOT NULL,
  nombre       VARCHAR(80)   NOT NULL,
  presentacion VARCHAR(30)   NOT NULL,
  id_categoria INT           NOT NULL,
  precio       DECIMAL(10,2) NOT NULL,
  existencia   INT           NOT NULL DEFAULT 0,
  familia      VARCHAR(40)   NULL,
  genero       ENUM('Dama','Caballero','Unisex') NULL,
  activo       TINYINT(1)    NOT NULL DEFAULT 1,
  CONSTRAINT uq_producto UNIQUE (marca, nombre, presentacion),
  CONSTRAINT chk_precio CHECK (precio >= 0),
  CONSTRAINT chk_existencia CHECK (existencia >= 0),
  CONSTRAINT fk_producto_categoria FOREIGN KEY (id_categoria)
    REFERENCES categoria(id_categoria)
);

CREATE TABLE cliente (
  id_cliente INT AUTO_INCREMENT PRIMARY KEY,
  nombre     VARCHAR(100) NOT NULL,
  telefono   VARCHAR(20)  NULL,
  correo     VARCHAR(100) NULL,
  CONSTRAINT chk_cliente_nombre CHECK (TRIM(nombre) <> '')
);

CREATE TABLE entrada_mercancia (
  id_entrada  INT AUTO_INCREMENT PRIMARY KEY,
  fecha       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  id_producto INT          NOT NULL,
  cantidad    INT          NOT NULL,
  nota        VARCHAR(100) NULL,
  CONSTRAINT chk_entrada_cantidad CHECK (cantidad > 0),
  CONSTRAINT fk_entrada_producto FOREIGN KEY (id_producto)
    REFERENCES producto(id_producto)
);

CREATE TABLE venta (
  id_venta   INT AUTO_INCREMENT PRIMARY KEY,
  fecha      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  id_cliente INT NULL,
  estado     ENUM('EN CAPTURA','CONFIRMADA','PAGADA') NOT NULL DEFAULT 'EN CAPTURA',
  CONSTRAINT fk_venta_cliente FOREIGN KEY (id_cliente)
    REFERENCES cliente(id_cliente)
);

CREATE TABLE detalle_venta (
  id_venta        INT           NOT NULL,
  id_producto     INT           NOT NULL,
  cantidad        INT           NOT NULL,
  precio_unitario DECIMAL(10,2) NOT NULL,
  descripcion     VARCHAR(170)  NULL,
  PRIMARY KEY (id_venta, id_producto),
  CONSTRAINT chk_detalle_cantidad CHECK (cantidad > 0),
  CONSTRAINT chk_detalle_precio CHECK (precio_unitario >= 0),
  CONSTRAINT fk_detalle_venta FOREIGN KEY (id_venta) REFERENCES venta(id_venta),
  CONSTRAINT fk_detalle_producto FOREIGN KEY (id_producto) REFERENCES producto(id_producto)
);

CREATE TABLE pago (
  id_pago  INT AUTO_INCREMENT PRIMARY KEY,
  id_venta INT           NOT NULL UNIQUE,
  fecha    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  importe  DECIMAL(10,2) NOT NULL,
  metodo   ENUM('EFECTIVO','TARJETA','TRANSFERENCIA') NOT NULL,
  CONSTRAINT chk_pago_importe CHECK (importe >= 0),
  CONSTRAINT fk_pago_venta FOREIGN KEY (id_venta) REFERENCES venta(id_venta)
);

-- usuario de la aplicación y permisos
CREATE USER 'perfumeria_app'@'localhost' IDENTIFIED BY 'Cambiar_Esta_Clave_2026';

GRANT SELECT, EXECUTE ON perfumeria.* TO 'perfumeria_app'@'localhost';

FLUSH PRIVILEGES;
