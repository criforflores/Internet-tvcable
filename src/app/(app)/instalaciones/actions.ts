"use server";

import { revalidatePath } from "next/cache";
import { exigirRol } from "@/lib/dal";
import { db } from "@/lib/db";
import { asignarTecnico, completarInstalacion } from "@/lib/servicios/clientes";
import { ErrorNegocio } from "@/lib/servicios/errores";
import { AsignarTecnicoSchema, CompletarInstalacionSchema } from "@/lib/validaciones";

export type EstadoAccion = { error?: string; ok?: string } | undefined;

async function ejecutar(fn: () => Promise<void>, ok: string): Promise<EstadoAccion> {
  try {
    await fn();
  } catch (e) {
    if (e instanceof ErrorNegocio) return { error: e.message };
    throw e;
  }
  revalidatePath("/instalaciones");
  revalidatePath("/clientes", "layout");
  return { ok };
}

export async function asignarTecnicoAccion(_prev: EstadoAccion, formData: FormData): Promise<EstadoAccion> {
  await exigirRol(["ADMIN", "REGISTRO"]);
  const datos = AsignarTecnicoSchema.safeParse(Object.fromEntries(formData));
  if (!datos.success) return { error: datos.error.issues[0]?.message ?? "Datos inválidos" };
  return ejecutar(() => asignarTecnico(db, datos.data.instalacionId, datos.data.tecnicoId), "Técnico asignado");
}

export async function completarInstalacionAccion(_prev: EstadoAccion, formData: FormData): Promise<EstadoAccion> {
  await exigirRol(["ADMIN", "REGISTRO"]);
  const datos = CompletarInstalacionSchema.safeParse(Object.fromEntries(formData));
  if (!datos.success) return { error: datos.error.issues[0]?.message ?? "Datos inválidos" };
  return ejecutar(
    () => completarInstalacion(db, datos.data.instalacionId, datos.data.costo),
    "Instalación realizada",
  );
}
