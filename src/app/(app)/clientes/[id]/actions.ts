"use server";

import { revalidatePath } from "next/cache";
import { exigirRol } from "@/lib/dal";
import { db } from "@/lib/db";
import { formatearBs } from "@/lib/montos";
import { actualizarContrato } from "@/lib/servicios/clientes";
import { ErrorNegocio } from "@/lib/servicios/errores";
import { CambioContratoSchema, erroresPorCampo, type ErroresCampo } from "@/lib/validaciones";

export type EstadoContrato = { errores?: ErroresCampo; ok?: string } | undefined;

export async function cambiarContratoAccion(_prev: EstadoContrato, formData: FormData): Promise<EstadoContrato> {
  await exigirRol(["ADMIN"]);
  const datos = CambioContratoSchema.safeParse(Object.fromEntries(formData));
  if (!datos.success) return { errores: erroresPorCampo(datos.error) };
  const { contratoId, ...cambio } = datos.data;
  try {
    const c = await actualizarContrato(db, contratoId, cambio);
    revalidatePath(`/clientes/${c.clienteId}`);
    revalidatePath("/clientes");
    return { ok: `Nuevo precio mensual: ${formatearBs(c.precioAcordado.toNumber())}. Se aplica desde la próxima mensualidad.` };
  } catch (e) {
    if (e instanceof ErrorNegocio) return { errores: { [e.campo ?? "_"]: [e.message] } };
    throw e;
  }
}
