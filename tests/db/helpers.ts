import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

/**
 * Tests contra PostgreSQL real. Se ejecutan solo si TEST_DATABASE_URL apunta a una base
 * cuyo nombre termina en "_test", porque cada test borra todas las tablas.
 */
export const TEST_DB_URL = process.env.TEST_DATABASE_URL;
export const hayBaseDeTest = Boolean(TEST_DB_URL && new URL(TEST_DB_URL).pathname.endsWith("_test"));

export function crearDbTest() {
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: TEST_DB_URL }) });
}

export async function limpiar(db: PrismaClient) {
  await db.$executeRawUnsafe(
    "TRUNCATE pagos, deudas, instalaciones, contratos, clientes, tecnicos, planes, usuarios RESTART IDENTITY CASCADE",
  );
}

export async function sembrarBasico(db: PrismaClient) {
  const internet = await db.plan.create({ data: { tipo: "INTERNET", nombre: "Internet 50 Mb", detalle: "50 Mb", precioMensual: 100 } });
  const tv = await db.plan.create({ data: { tipo: "TV", nombre: "TV 100 canales", detalle: "100 canales", precioMensual: 70 } });
  const inactivo = await db.plan.create({
    data: { tipo: "TV", nombre: "TV vieja", detalle: "50 canales", precioMensual: 40, activo: false },
  });
  const tecnico = await db.tecnico.create({ data: { nombre: "Juan", telefono: "71234567" } });
  return { internet, tv, inactivo, tecnico };
}
