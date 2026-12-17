"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { exigirRol } from "@/lib/dal";
import { db } from "@/lib/db";
import { registrarCliente } from "@/lib/servicios/clientes";
import { ErrorNegocio } from "@/lib/servicios/errores";
import { erroresPorCampo, NuevoClienteSchema, type ErroresCampo } from "@/lib/validaciones";

export type EstadoNuevoCliente = {
  errores?: ErroresCampo;
  mensaje?: string;
  valores?: Record<string, string>;
} | undefined;

export async function crearCliente(_prev: EstadoNuevoCliente, formData: FormData): Promise<EstadoNuevoCliente> {
  await exigirRol(["ADMIN", "REGISTRO"]);

  const valores = Object.fromEntries(
    [...formData.entries()].filter(([k]) => !k.startsWith("$")).map(([k, v]) => [k, String(v)]),
  );
  const datos = NuevoClienteSchema.safeParse(valores);
  if (!datos.success) return { errores: erroresPorCampo(datos.error), valores };

  let id: number;
  try {
    id = await registrarCliente(db, datos.data);
  } catch (e) {
    if (e instanceof ErrorNegocio) {
      return e.campo ? { errores: { [e.campo]: [e.message] }, valores } : { mensaje: e.message, valores };
    }
    throw e;
  }
  revalidatePath("/clientes");
  revalidatePath("/instalaciones");
  redirect(`/clientes/${id}?nuevo=1`);
}
