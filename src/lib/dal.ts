import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";
import { RUTA_INICIO, type Rol } from "./permisos";
import { COOKIE_SESION, leerSesion, type Sesion } from "./session-token";

/**
 * Verificación segura: además de validar la cookie, confirma en la base que el
 * usuario sigue activo y toma su rol actual (por si el admin lo cambió).
 */
export const obtenerUsuario = cache(async (): Promise<Sesion | null> => {
  const token = (await cookies()).get(COOKIE_SESION)?.value;
  const sesion = await leerSesion(token);
  if (!sesion) return null;
  const usuario = await db.usuario.findUnique({
    where: { id: sesion.userId },
    select: { id: true, nombre: true, rol: true, activo: true },
  });
  if (!usuario?.activo) return null;
  return { userId: usuario.id, nombre: usuario.nombre, rol: usuario.rol };
});

/** Para páginas y server actions: exige sesión y, si se indica, uno de los roles. */
export async function exigirRol(roles?: readonly Rol[]): Promise<Sesion> {
  const usuario = await obtenerUsuario();
  if (!usuario) redirect("/login");
  if (roles && !roles.includes(usuario.rol)) redirect(`${RUTA_INICIO}?denegado=1`);
  return usuario;
}
