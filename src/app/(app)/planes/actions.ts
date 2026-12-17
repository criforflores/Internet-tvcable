"use server";

import { revalidatePath } from "next/cache";
import { exigirRol } from "@/lib/dal";
import { db } from "@/lib/db";
import { formatearBs } from "@/lib/montos";
import { actualizarPlan } from "@/lib/servicios/admin";
import { ErrorNegocio } from "@/lib/servicios/errores";
import { PlanSchema } from "@/lib/validaciones";

export type EstadoPlan = { error?: string; ok?: string } | undefined;

export async function guardarPlan(_prev: EstadoPlan, formData: FormData): Promise<EstadoPlan> {
  await exigirRol(["ADMIN"]);
  const datos = PlanSchema.safeParse({
    id: formData.get("id"),
    precioMensual: formData.get("precioMensual"),
    activo: formData.get("activo") ?? "false",
  });
  if (!datos.success) return { error: datos.error.issues[0]?.message ?? "Datos inválidos" };
  try {
    const plan = await actualizarPlan(db, datos.data.id, datos.data);
    revalidatePath("/planes");
    revalidatePath("/clientes/nuevo");
    return { ok: `Guardado: ${formatearBs(plan.precioMensual.toNumber())}${plan.activo ? "" : " (no disponible)"}` };
  } catch (e) {
    if (e instanceof ErrorNegocio) return { error: e.message };
    throw e;
  }
}
