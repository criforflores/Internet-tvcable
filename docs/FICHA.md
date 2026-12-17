# Ficha del proyecto: RedCable

Proyecto final · Next.js (App Router, TypeScript strict) · PostgreSQL · Vercel · 4 sesiones (~12 h)

> Versión actualizada de la ficha original con las decisiones tomadas durante la construcción. Los cambios respecto a la ficha inicial están marcados con **(actualizado)**.

## 1. Nombre del proyecto

**RedCable**: registro de servicios de internet y TV cable.

## 2. Problema que resuelve

Un proveedor real de internet y TV cable en Bolivia anota en papel qué servicios pide cada cliente, cuándo se instala y cuánto debe. Esto hace difícil saber qué instalaciones están pendientes, cuánto debe cada cliente y qué se cobró. El sistema reemplaza el cuaderno por un registro digital compartido por los empleados.

## 3. Usuario principal

Los empleados del negocio (el cliente final no entra al sistema), con roles fijos:

- **Administrador:** gestiona todo, incluidos usuarios, precios de planes y precios especiales por cliente.
- **Registro:** registra clientes y servicios, y agenda instalaciones.
- **Cajero:** genera deudas y registra cobros.

## 4. Rutas o pantallas

| Ruta | Qué hace | Rol |
| --- | --- | --- |
| `/login` | Inicio de sesión de empleados. | Todos |
| `/clientes` | Lista y búsqueda de clientes por nombre o CI, con su estado de deuda. | Admin, Registro, Cajero |
| `/clientes/nuevo` | Registra al cliente y sus servicios (internet, TV o combo) con descuento opcional y agenda la instalación. | Admin, Registro |
| `/clientes/[id]` | Detalle: datos, servicios contratados, instalación, deudas y pagos. El Admin puede cambiar el plan o fijar un precio especial **(actualizado)**. | Admin, Registro, Cajero |
| `/instalaciones` | Agenda de instalaciones pendientes; asigna técnico, marca como realizada y registra el costo de instalación. | Admin, Registro |
| `/cobros` | Genera las deudas del mes y registra pagos de deudas pendientes. | Admin, Cajero |
| `/planes` | Edita precios mensuales y disponibilidad de los planes. | Admin |
| `/usuarios` | Crea usuarios, asigna rol y los desactiva o reactiva. | Admin |

Planes iniciales: Internet 50 Mb (100 Bs), Internet 100 Mb (180 Bs), TV 100 canales (70 Bs), TV 150 canales (110 Bs). Combo = suma, menos el descuento manual opcional.

## 5. Flujo principal

1. El empleado de Registro inicia sesión.
2. Registra al cliente (nombre, CI, teléfono, referencia de ubicación).
3. Elige servicios: un plan de internet, uno de TV o ambos; aplica descuento si corresponde.
4. Se agenda la instalación con fecha máxima de 2 días (hora de Bolivia) y se asigna un técnico (puede asignarse después en `/instalaciones`).
5. Tras instalar, se marca como realizada y se ingresa el costo de instalación, que genera una deuda por instalación (una sola vez).
6. Cada mes, el Cajero pulsa «Generar deudas del mes»: se crea una deuda por cada contrato activo según su precio acordado. **(actualizado)** En el mes de la instalación solo se cobra la instalación; la primera mensualidad se genera a partir del mes siguiente.
7. Cuando el cliente paga, el Cajero registra el cobro y la deuda queda pagada.

## 6. Datos que se guardan

| Entidad | Campos principales |
| --- | --- |
| Usuario | id, nombre, email, contraseña (hash bcrypt), rol (ADMIN / REGISTRO / CAJERO), activo |
| Cliente | id, nombre, CI (único), teléfono, referencia de ubicación, fecha de registro |
| Plan | id, tipo (INTERNET / TV), nombre, detalle (Mb o canales), precio mensual, activo |
| Contrato | id, cliente, plan de internet (opcional), plan de TV (opcional), precio acordado, descuento, precio especial (sí/no) **(actualizado)**, estado, fecha de alta |
| Técnico | id, nombre, teléfono |
| Instalación | id, contrato, técnico, fecha programada, fecha realizada, costo, estado (PENDIENTE / REALIZADA) |
| Deuda | id, contrato, tipo (INSTALACIÓN / MENSUAL), periodo (AAAA-MM), monto, estado (PENDIENTE / PAGADA) |
| Pago | id, deuda (única), monto, fecha, usuario que cobró |

## 7. Reglas de negocio **(actualizado)**

- **Precio congelado:** el contrato guarda su precio acordado. Cambiar el precio de un plan en `/planes` aplica solo a contratos nuevos; los existentes conservan su precio y las deudas ya generadas nunca cambian.
- **Cliente especial:** el Administrador (solo él) puede cambiar el plan de un contrato o fijarle un precio mensual especial desde `/clientes/[id]`. Se aplica desde la próxima mensualidad que se genere y se puede volver a cambiar a mano cada mes.
- **Sin duplicados:** una deuda mensual por contrato y periodo (restricción única); pulsar «Generar deudas del mes» varias veces no duplica.
- **Sin doble cobro:** el pago es completo y una deuda solo puede tener un pago.
- **Usuarios:** nadie puede desactivarse ni quitarse el rol de Administrador a sí mismo, y siempre queda al menos un Administrador activo. Un usuario desactivado pierde el acceso de inmediato.

## 8. Decisiones técnicas **(actualizado)**

| Tema | Decisión |
| --- | --- |
| ORM y migraciones | Prisma 7 con `@prisma/adapter-pg` y migraciones en `prisma/migrations`. |
| Autenticación | Sesión propia: cookie `httpOnly` con JWT firmado (jose), contraseñas con bcrypt, proxy por rol y verificación en base en cada página y acción. |
| Base de datos en producción | **Prisma Postgres** desde la integración de Vercel (crea `DATABASE_URL`). |
| Despliegue | Vercel. En producción el build aplica migraciones y la semilla automáticamente (`scripts/build.sh`). |
| Zona horaria | Hora de Bolivia (UTC−4) para periodos, plazo de 2 días e inicio del día. |
| Tests | Vitest: unitarios (montos, fechas, permisos, sesión, validaciones) y de integración contra PostgreSQL (alta de clientes, instalaciones, deudas sin duplicados, cobros, planes, usuarios y precio especial). CI en GitHub Actions. |

## 9. Fuera de alcance

- Permisos configurables por pantalla (se usan roles fijos).
- Facturación electrónica (SIN) y recibos fiscales.
- Pagos en línea y portal o app para clientes.
- Avisos por WhatsApp o SMS.
- Cortes automáticos por mora y reconexiones.
- Reportes de fallas o soporte técnico.
- App móvil para técnicos.
- Pagos parciales, prorrateos y reportes avanzados.

## 10. Mejoras posibles

- Cron de Vercel para generar las deudas del mes automáticamente.
- Gestión de técnicos desde la app (hoy vienen de la semilla).
- Reporte de cobros por rango de fechas.
