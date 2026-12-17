"use server";

import { revalidatePath } from "next/cache";
import { exigirRol } from "@/lib/dal";
import { db } from "@/lib/db";
import { actualizarUsuario, crearUsuario } from "@/lib/servicios/admin";
import { ErrorNegocio } from "@/lib/servicios/errores";
import { CambioUsuarioSchema, erroresPorCampo, NuevoUsuarioSchema, type ErroresCampo } from "@/lib/validaciones";

export type EstadoNuevoUsuario =
  | { errores?: ErroresCampo; ok?: string; valores?: Record<string, string> }
  | undefined;

export async function crearUsuarioAccion(_prev: EstadoNuevoUsuario, formData: FormData): Promise<EstadoNuevoUsuario> {
  await exigirRol(["ADMIN"]);
  const valores = {
    nombre: String(formData.get("nombre") ?? ""),
    email: String(formData.get("email") ?? ""),
    rol: String(formData.get("rol") ?? ""),
  };
  const datos = NuevoUsuarioSchema.safeParse({ ...valores, password: formData.get("password") });
  if (!datos.success) return { errores: erroresPorCampo(datos.error), valores };
  try {
    await crearUsuario(db, datos.data);
  } catch (e) {
    if (e instanceof ErrorNegocio) return { errores: { [e.campo ?? "_"]: [e.message] }, valores };
    throw e;
  }
  revalidatePath("/usuarios");
  return { ok: `Usuario ${datos.data.email} creado` };
}

export type EstadoCambio = { error?: string } | undefined;

export async function cambiarUsuarioAccion(_prev: EstadoCambio, formData: FormData): Promise<EstadoCambio> {
  const actor = await exigirRol(["ADMIN"]);
  const datos = CambioUsuarioSchema.safeParse(Object.fromEntries(formData));
  if (!datos.success) return { error: "Datos inválidos" };
  const { id, ...cambios } = datos.data;
  try {
    await actualizarUsuario(db, id, cambios, actor.userId);
  } catch (e) {
    if (e instanceof ErrorNegocio) return { error: e.message };
    throw e;
  }
  revalidatePath("/usuarios");
  return undefined;
}
