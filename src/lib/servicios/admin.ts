/** Administración de planes y usuarios (solo rol ADMIN). */
import bcrypt from "bcryptjs";
import type { PrismaClient } from "@/generated/prisma/client";
import type { Rol } from "../permisos";
import { ErrorNegocio, esViolacionUnica } from "./errores";

type Db = PrismaClient;

/**
 * Cambia el precio o la disponibilidad de un plan. Los contratos existentes conservan su
 * precio acordado: el nuevo precio solo aplica a contratos que se registren después.
 */
export async function actualizarPlan(db: Db, id: number, datos: { precioMensual: number; activo: boolean }) {
  try {
    return await db.plan.update({ where: { id }, data: datos });
  } catch (e) {
    if ((e as { code?: string }).code === "P2025") throw new ErrorNegocio("El plan no existe");
    throw e;
  }
}

export async function crearUsuario(
  db: Db,
  datos: { nombre: string; email: string; password: string; rol: Rol },
) {
  const passwordHash = await bcrypt.hash(datos.password, 10);
  try {
    return await db.usuario.create({
      data: { nombre: datos.nombre, email: datos.email, rol: datos.rol, passwordHash },
      select: { id: true },
    });
  } catch (e) {
    if (esViolacionUnica(e, "email")) throw new ErrorNegocio("Ya existe un usuario con ese correo", "email");
    throw e;
  }
}

/**
 * Cambia rol o estado de un usuario. Protege contra quedarse sin administradores:
 * nadie puede desactivarse ni quitarse el rol de admin a sí mismo, y siempre queda un admin activo.
 */
export async function actualizarUsuario(
  db: Db,
  id: number,
  cambios: { rol?: Rol; activo?: boolean },
  actorId: number,
) {
  return db.$transaction(async (tx) => {
    const usuario = await tx.usuario.findUnique({ where: { id } });
    if (!usuario) throw new ErrorNegocio("El usuario no existe");

    const rol = cambios.rol ?? usuario.rol;
    const activo = cambios.activo ?? usuario.activo;
    const dejaDeSerAdminActivo = usuario.rol === "ADMIN" && usuario.activo && (rol !== "ADMIN" || !activo);

    if (id === actorId && (rol !== usuario.rol || !activo)) {
      throw new ErrorNegocio("No puedes cambiar tu propio rol ni desactivarte");
    }
    if (dejaDeSerAdminActivo) {
      const otros = await tx.usuario.count({ where: { rol: "ADMIN", activo: true, id: { not: id } } });
      if (otros === 0) throw new ErrorNegocio("Debe quedar al menos un administrador activo");
    }
    return tx.usuario.update({ where: { id }, data: { rol, activo } });
  });
}
