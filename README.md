# RedCable

Registro de servicios de internet y TV cable: clientes, servicios contratados, instalaciones, deudas y cobros. Proyecto final del curso «Desarrollo de Software con IA y Claude Code».

La definición del proyecto (rutas, flujo, datos y reglas) está en [docs/FICHA.md](docs/FICHA.md).

## Stack

- Next.js 16 (App Router) con TypeScript en modo strict y Tailwind CSS
- PostgreSQL con Prisma 7 (migraciones en `prisma/migrations`)
- Sesión propia: cookie `httpOnly` firmada con JWT (jose) y contraseñas con bcrypt
- Tests con Vitest
- Despliegue en Vercel con Prisma Postgres (o Neon)

## Roles

| Rol | Pantallas |
| --- | --- |
| Administrador | Todas |
| Registro | Clientes, nuevo cliente, instalaciones |
| Cajero | Clientes, cobros |

Las reglas están en `src/lib/permisos.ts`. El proxy (`src/proxy.ts`) redirige según la cookie, y cada página y acción vuelve a comprobar el usuario en la base con `exigirRol()` (`src/lib/dal.ts`).

## Puesta en marcha local

```bash
cp .env.example .env          # completa DATABASE_URL y SESSION_SECRET
npm install                   # también genera el cliente de Prisma
npm run db:migrate            # crea las tablas
npm run db:seed               # planes, usuarios, técnicos y clientes de demostración
npm run dev
```

Usuarios semilla (contraseña `cambiar123`, o la de `SEED_PASSWORD`):

- `admin@redcable.bo` (Administrador)
- `registro@redcable.bo` (Registro)
- `cajero@redcable.bo` (Cajero)

Cambia estas contraseñas antes de usar el sistema con datos reales.

## Scripts

| Script | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm test` | Tests (Vitest). Los de base de datos corren si `TEST_DATABASE_URL` apunta a una base `*_test` con migraciones aplicadas |
| `npm run typecheck` | Genera tipos y corre `tsc --noEmit` |
| `npm run lint` | ESLint |
| `npm run db:migrate` | Crea y aplica migraciones en desarrollo |
| `npm run db:deploy` | Aplica migraciones pendientes (producción) |
| `npm run db:seed` | Carga los datos semilla |

## Despliegue en Vercel

1. **Importa el repo** en Vercel (*Add New → Project → criforflores/internet-tvcable*).
2. **Base de datos:** en *Optional Integrations* (o luego en *Storage*) agrega **Prisma Postgres** y conéctala a *Production* y *Preview*. Crea `DATABASE_URL` sola (una URL `postgres://…db.prisma.io…`), que es la que usa la app. También sirve Neon: usa su cadena con `?sslmode=require` como `DATABASE_URL`.
3. **Variables de entorno** (Settings → Environment Variables):
   - `SESSION_SECRET`: obligatoria; genera una con `openssl rand -base64 32` (o cualquier texto aleatorio de más de 32 caracteres).
   - `SEED_PASSWORD`: contraseña inicial de los usuarios semilla (si no la defines es `cambiar123`).
   - `SEED_DEMO=false`: opcional, para no cargar los 3 clientes de demostración.
4. **Deploy.** En producción el build (`scripts/build.sh`) aplica las migraciones y la semilla automáticamente; la semilla no duplica datos en los siguientes deploys.
5. Entra con `admin@redcable.bo` y la contraseña de `SEED_PASSWORD`. Desde **Usuarios** crea las cuentas reales y desactiva las de ejemplo que no uses.

Si agregas las variables después del primer deploy, vuelve a desplegar (*Deployments → … → Redeploy*) para que se apliquen.

## Avance

- [x] Sesión 1: base del proyecto, esquema, semilla, login con roles y `/clientes`
- [x] Sesión 2: `/clientes/nuevo`, `/clientes/[id]`, `/instalaciones`
- [x] Sesión 3: `/cobros` (generar deudas del mes sin duplicados y registrar pagos)
- [x] Sesión 4: `/planes`, `/usuarios` y guía de despliegue
- [ ] Publicar en Vercel (pasos arriba)
