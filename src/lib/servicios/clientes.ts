/**
 * Reglas de negocio de clientes, contratos e instalaciones.
 * Reciben el cliente de Prisma como parámetro para poder probarlas contra una base de test.
 */
import type { PrismaClient } from "@/generated/prisma/client";
import { fechaDesdeDia } from "../fechas";
import { calcularPrecioContrato } from "../montos";
import type { NuevoCliente } from "../validaciones";
import { ErrorNegocio, esViolacionUnica } from "./errores";

type Db = PrismaClient;

async function planActivo(db: Db, id: number | undefined, tipo: "INTERNET" | "TV") {
  if (id == null) return null;
  const plan = await db.plan.findUnique({ where: { id } });
  if (!plan || !plan.activo || plan.tipo !== tipo) {
    throw new ErrorNegocio(`El plan de ${tipo === "TV" ? "TV" : "internet"} elegido no está disponible`);
  }
  return plan;
}

/** Registra cliente + contrato + instalación pendiente. Devuelve el id del cliente. */
export async function registrarCliente(db: Db, datos: NuevoCliente): Promise<number> {
  const internet = await planActivo(db, datos.planInternetId, "INTERNET");
  const tv = await planActivo(db, datos.planTvId, "TV");

  let precio: number;
  try {
    precio = calcularPrecioContrato({
      precioInternet: internet?.precioMensual.toNumber(),
      precioTv: tv?.precioMensual.toNumber(),
      descuento: datos.descuento,
    });
  } catch (e) {
    throw new ErrorNegocio((e as Error).message, "descuento");
  }

  if (datos.tecnicoId != null && !(await db.tecnico.findUnique({ where: { id: datos.tecnicoId } }))) {
    throw new ErrorNegocio("El técnico elegido no existe", "tecnicoId");
  }

  try {
    const cliente = await db.cliente.create({
      data: {
        nombre: datos.nombre,
        ci: datos.ci,
        telefono: datos.telefono,
        referenciaUbicacion: datos.referenciaUbicacion,
        contratos: {
          create: {
            planInternetId: internet?.id,
            planTvId: tv?.id,
            precioAcordado: precio,
            descuento: datos.descuento,
            instalacion: {
              create: {
                fechaProgramada: fechaDesdeDia(datos.fechaProgramada),
                tecnicoId: datos.tecnicoId,
              },
            },
          },
        },
      },
      select: { id: true },
    });
    return cliente.id;
  } catch (e) {
    if (esViolacionUnica(e, "ci")) throw new ErrorNegocio("Ya existe un cliente con ese CI", "ci");
    throw e;
  }
}

export async function asignarTecnico(db: Db, instalacionId: number, tecnicoId: number) {
  if (!(await db.tecnico.findUnique({ where: { id: tecnicoId } }))) {
    throw new ErrorNegocio("El técnico elegido no existe");
  }
  const { count } = await db.instalacion.updateMany({
    where: { id: instalacionId, estado: "PENDIENTE" },
    data: { tecnicoId },
  });
  if (count === 0) throw new ErrorNegocio("La instalación no existe o ya fue realizada");
}

/**
 * Marca la instalación como realizada y genera la deuda por instalación (si el costo es mayor a 0).
 * Es atómico y no se puede repetir: una instalación ya realizada no genera otra deuda.
 */
export async function completarInstalacion(
  db: Db,
  instalacionId: number,
  costo: number,
  ahora: Date = new Date(),
) {
  await db.$transaction(async (tx) => {
    const instalacion = await tx.instalacion.findUnique({ where: { id: instalacionId } });
    if (!instalacion) throw new ErrorNegocio("La instalación no existe");
    if (!instalacion.tecnicoId) throw new ErrorNegocio("Asigna un técnico antes de marcarla como realizada");

    const { count } = await tx.instalacion.updateMany({
      where: { id: instalacionId, estado: "PENDIENTE" },
      data: { estado: "REALIZADA", fechaRealizada: ahora, costo },
    });
    if (count === 0) throw new ErrorNegocio("La instalación ya fue marcada como realizada");

    if (costo > 0) {
      await tx.deuda.create({
        data: { contratoId: instalacion.contratoId, tipo: "INSTALACION", monto: costo },
      });
    }
  });
}

/** Todo lo que muestra /clientes/[id]. */
export function obtenerCliente(db: Db, id: number) {
  return db.cliente.findUnique({
    where: { id },
    include: {
      contratos: {
        orderBy: { fechaAlta: "desc" },
        include: {
          planInternet: true,
          planTv: true,
          instalacion: { include: { tecnico: true } },
          deudas: {
            orderBy: [{ creadaEn: "desc" }],
            include: { pago: { include: { usuario: { select: { nombre: true } } } } },
          },
        },
      },
    },
  });
}

export function listarInstalaciones(db: Db) {
  const include = {
    tecnico: true,
    contrato: {
      include: {
        cliente: { select: { id: true, nombre: true, telefono: true, referenciaUbicacion: true } },
        planInternet: { select: { nombre: true } },
        planTv: { select: { nombre: true } },
      },
    },
  } as const;
  return Promise.all([
    db.instalacion.findMany({
      where: { estado: "PENDIENTE" },
      orderBy: [{ fechaProgramada: "asc" }, { id: "asc" }],
      include,
    }),
    db.instalacion.findMany({
      where: { estado: "REALIZADA" },
      orderBy: { fechaRealizada: "desc" },
      take: 10,
      include,
    }),
  ]);
}
