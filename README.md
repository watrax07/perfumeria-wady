# Perfumería Esencia Selecta

Sistema de inventario y ventas para una perfumería. Es un programa de consola hecho en **Node.js** que se conecta a una base de datos **MySQL**. También incluye una versión web opcional que se abre desde el menú.

## Requisitos

- **MySQL Server 8.0.16 o superior** (se necesita para que funcionen los `CHECK` de las tablas).
- **Node.js 20.6 o superior** (el programa usa `--env-file` para leer la configuración).
- Una cuenta de administrador de MySQL (`root`) **solo para crear la base**. El programa nunca usa esa cuenta.

## Instalación

### 1. Descargar el proyecto

```
git clone https://github.com/watrax07/perfumeria-wady.git
cd perfumeria-wady
```

### 2. Instalar las dependencias

```
npm install
```

### 3. Crear la base de datos

Entra a MySQL como administrador desde la carpeta del proyecto:

```
mysql -u root -p
```

Ejecuta los scripts **en este orden** (cada uno depende del anterior):

```sql
SOURCE bd/general.sql;
SOURCE bd/funciones.sql;
SOURCE bd/vistas.sql;
SOURCE bd/procedimientos.sql;
SOURCE bd/triggers.sql;
SOURCE bd/datos_prueba.sql;
```

| Script | Qué hace |
|---|---|
| `general.sql` | Crea la base `perfumeria`, las tablas y el usuario `perfumeria_app` con sus permisos |
| `funciones.sql` | Funciones `fn_total_venta` y `fn_ingresos_periodo` |
| `vistas.sql` | Vistas que usa el programa para consultar e imprimir informes |
| `procedimientos.sql` | Procedimientos para dar de alta y modificar datos, confirmar ventas y registrar pagos |
| `triggers.sql` | Triggers de entradas de mercancía (suman existencias) y de pagos (marcan la venta como pagada) |
| `datos_prueba.sql` | Datos ficticios para la demostración y consultas para comprobar los resultados |

Si usas **MySQL Workbench**: *File > Open SQL Script*, abre cada archivo en el mismo orden y ejecútalo con el rayo.

> Los scripts se corren **una sola vez**, en un servidor donde todavía no exista la base `perfumeria` ni el usuario `perfumeria_app`.

### 4. Revisar la configuración

El archivo `.env` ya viene en el repositorio con los datos de conexión de prueba (datos ficticios):

```
DB_HOST=localhost
DB_PORT=3306
DB_NAME=perfumeria
DB_USER=perfumeria_app
DB_PASSWORD=...
```

La contraseña del `.env` es la misma con la que `bd/general.sql` crea el usuario, así que no hay que cambiar nada. Si MySQL usa otro puerto, cambia `DB_PORT`.

Opcional: agrega `WEB_PORT=8080` si quieres que la versión web use otro puerto (por defecto usa el 3000).

### 5. Ejecutar

```
npm start
```

Si todo está bien, aparece:

```
Conectado a la base de datos como: perfumeria_app@localhost
```

y después el menú principal.

## Uso

```
1) Categorías y productos    alta, modificación, activar/desactivar y búsqueda
2) Clientes                  alta, modificación, búsqueda e historial de compras
3) Entradas y existencias    registrar mercancía, historial y existencias
4) Ventas                    nueva venta, continuar una en captura, detalle y búsqueda
5) Pagos                     registrar el pago y ver ventas pendientes de cobro
6) Consultas e informes      ventas del día, ingresos, más vendidos, existencias y total de una venta
7) Abrir versión web         abre el navegador con la versión web
0) Salir
```

**Flujo de una venta:** `4` → `1` → Enter (venta de mostrador) o el id de un cliente → agregar productos con su id y cantidad → revisar el total → `4` para confirmar → menú `5` → `1` para registrar el pago.

Al modificar un registro se muestra el valor actual entre corchetes; con Enter se conserva.

**Versión web:** la opción `7` abre `http://localhost:3000/` en el navegador. Tiene las mismas secciones que el menú y usa la misma conexión, vistas y procedimientos. Funciona mientras el programa de consola siga abierto.

## Problemas comunes

| Mensaje | Solución |
|---|---|
| `Access denied for user 'perfumeria_app'@'localhost'` | La contraseña del `.env` no coincide con la del usuario en MySQL. Como root: `ALTER USER 'perfumeria_app'@'localhost' IDENTIFIED BY '<la del .env>';` |
| `Unknown database 'perfumeria'` | Faltó ejecutar los scripts del paso 3. |
| `Falta la configuración` | No existe el archivo `.env` en la carpeta del proyecto. |
| `El programa no se conecta como root` | En el `.env` debe ir `DB_USER=perfumeria_app`, nunca root. |
| `Can't create database 'perfumeria'; database exists` | La base ya se había creado; los scripts son para una instalación nueva. |
