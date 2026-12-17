import "server-only";
import { db } from "./db";
import { totalPendiente } from "./montos";
import type { Prisma } from "@/generated/prisma/client";

export type ClienteListado = {
  id: number;
  nombre: string;
  ci: string;
  telefono: string;
  servicios: string[];
  deudaPendiente: number;
  deudasPendientes: number;
};

/** Lista clientes, filtrando por nombre o CI, con su deuda pendiente. */
export async function listarClientes(busqueda = ""): Promise<ClienteListado[]> {
  const q = busqueda.trim();
  const where: Prisma.ClienteWhereInput = q
    ? {
        OR: [
          { nombre: { contains: q, mode: "insensitive" } },
          { ci: { contains: q, mode: "insensitive" } },
        ],
      }
    : {};

  const clientes = await db.cliente.findMany({
    where,
    orderBy: { nombre: "asc" },
    take: 100,
    include: {
      contratos: {
        where: { estado: "ACTIVO" },
        include: {
          planInternet: { select: { nombre: true } },
          planTv: { select: { nombre: true } },
          deudas: { where: { estado: "PENDIENTE" }, select: { monto: true, estado: true } },
        },
      },
    },
  });

  return clientes.map((c) => {
    const deudas = c.contratos.flatMap((k) =>
      k.deudas.map((d) => ({ monto: d.monto.toNumber(), estado: d.estado })),
    );
    return {
      id: c.id,
      nombre: c.nombre,
      ci: c.ci,
      telefono: c.telefono,
      servicios: c.contratos.flatMap((k) =>
        [k.planInternet?.nombre, k.planTv?.nombre].filter((s): s is string => Boolean(s)),
      ),
      deudaPendiente: totalPendiente(deudas),
      deudasPendientes: deudas.length,
    };
  });
}
