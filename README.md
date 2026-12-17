# RedCable

Registro de servicios de internet y TV cable: clientes, servicios contratados, instalaciones, deudas y cobros. Proyecto final del curso «Desarrollo de Software con IA y Claude Code».

## Stack

- Next.js 16 (App Router) con TypeScript en modo strict y Tailwind CSS
- PostgreSQL con Prisma 7 (migraciones en `prisma/migrations`)
- Sesión propia: cookie `httpOnly` firmada con JWT (jose) y contraseñas con bcrypt
- Tests con Vitest
- Despliegue en Vercel con PostgreSQL en Neon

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

1. Crea una base en Neon (o desde la integración de Neon en Vercel) y copia la cadena de conexión.
2. En Vercel, define `DATABASE_URL` y `SESSION_SECRET` (`openssl rand -base64 32`).
3. Aplica migraciones y semilla contra Neon desde tu máquina: `DATABASE_URL=... npm run db:deploy && DATABASE_URL=... npm run db:seed`.

## Avance

- [x] Sesión 1: base del proyecto, esquema, semilla, login con roles y `/clientes`
- [x] Sesión 2: `/clientes/nuevo`, `/clientes/[id]`, `/instalaciones`
- [x] Sesión 3: `/cobros` (generar deudas del mes sin duplicados y registrar pagos)
- [ ] Sesión 4: `/planes`, `/usuarios`, despliegue y pulido
