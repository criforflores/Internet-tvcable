/** Generación de deudas mensuales y registro de pagos. */
import type { PrismaClient } from "@/generated/prisma/client";
import { periodoBolivia } from "../fechas";
import { ErrorNegocio } from "./errores";

type Db = PrismaClient;

export type ResultadoGeneracion = { periodo: string; creadas: number; yaExistian: number };

/**
 * ¿Se cobra mensualidad de `periodo` a un contrato instalado en `fechaRealizada`?
 * En el mes de la instalación solo se cobra la instalación; la mensualidad empieza el mes siguiente.
 */
export function cobraMensualidad(fechaRealizada: Date | null, periodo: string): boolean {
  return fechaRealizada != null && periodoBolivia(fechaRealizada) < periodo;
}

/**
 * Crea la deuda mensual de cada contrato activo instalado antes de este mes, por su precio acordado.
 * Se puede pulsar varias veces: la restricción única (contrato, tipo, periodo) evita duplicados.
 */
export async function generarDeudasDelMes(db: Db, ahora: Date = new Date()): Promise<ResultadoGeneracion> {
  const periodo = periodoBolivia(ahora);
  const candidatos = await db.contrato.findMany({
    where: { estado: "ACTIVO", instalacion: { estado: "REALIZADA" } },
    select: { id: true, precioAcordado: true, instalacion: { select: { fechaRealizada: true } } },
  });
  const contratos = candidatos.filter((c) => cobraMensualidad(c.instalacion?.fechaRealizada ?? null, periodo));
  const { count } = await db.deuda.createMany({
    data: contratos.map((c) => ({ contratoId: c.id, tipo: "MENSUAL" as const, periodo, monto: c.precioAcordado })),
    skipDuplicates: true,
  });
  return { periodo, creadas: count, yaExistian: contratos.length - count };
}

/** Registra el pago completo de una deuda pendiente. No se puede cobrar dos veces. */
export async function registrarPago(db: Db, deudaId: number, usuarioId: number, ahora: Date = new Date()) {
  return db.$transaction(async (tx) => {
    const deuda = await tx.deuda.findUnique({ where: { id: deudaId } });
    if (!deuda) throw new ErrorNegocio("La deuda no existe");
    const { count } = await tx.deuda.updateMany({
      where: { id: deudaId, estado: "PENDIENTE" },
      data: { estado: "PAGADA" },
    });
    if (count === 0) throw new ErrorNegocio("Esta deuda ya fue cobrada");
    return tx.pago.create({ data: { deudaId, monto: deuda.monto, usuarioId, fecha: ahora } });
  });
}

/** Deudas pendientes, filtradas por nombre o CI del cliente. */
export function listarDeudasPendientes(db: Db, busqueda = "") {
  const q = busqueda.trim();
  return db.deuda.findMany({
    where: {
      estado: "PENDIENTE",
      ...(q && {
        contrato: {
          cliente: {
            OR: [
              { nombre: { contains: q, mode: "insensitive" as const } },
              { ci: { contains: q, mode: "insensitive" as const } },
            ],
          },
        },
      }),
    },
    orderBy: [{ contrato: { cliente: { nombre: "asc" } } }, { creadaEn: "asc" }],
    take: 200,
    include: { contrato: { include: { cliente: { select: { id: true, nombre: true, ci: true } } } } },
  });
}

/** Pagos registrados desde el inicio del día dado (hora de Bolivia). */
export function listarPagosDesde(db: Db, desde: Date) {
  return db.pago.findMany({
    where: { fecha: { gte: desde } },
    orderBy: { fecha: "desc" },
    include: {
      usuario: { select: { nombre: true } },
      deuda: { include: { contrato: { include: { cliente: { select: { id: true, nombre: true } } } } } },
    },
  });
}
