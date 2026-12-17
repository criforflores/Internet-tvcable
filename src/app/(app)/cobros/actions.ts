"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { exigirRol } from "@/lib/dal";
import { db } from "@/lib/db";
import { nombrePeriodo } from "@/lib/fechas";
import { formatearBs } from "@/lib/montos";
import { generarDeudasDelMes, registrarPago } from "@/lib/servicios/cobros";
import { ErrorNegocio } from "@/lib/servicios/errores";

export type EstadoCobro = { error?: string; ok?: string } | undefined;

function refrescar() {
  revalidatePath("/cobros");
  revalidatePath("/clientes", "layout");
}

export async function generarDeudasAccion(): Promise<EstadoCobro> {
  await exigirRol(["ADMIN", "CAJERO"]);
  const r = await generarDeudasDelMes(db);
  refrescar();
  const mes = nombrePeriodo(r.periodo);
  if (r.creadas === 0) {
    return { ok: `Las deudas de ${mes} ya estaban generadas (${r.yaExistian} contratos).` };
  }
  return {
    ok: `${r.creadas === 1 ? "Se generó 1 deuda" : `Se generaron ${r.creadas} deudas`} de ${mes}${r.yaExistian ? `; ${r.yaExistian} ya existían` : ""}.`,
  };
}

const PagoSchema = z.object({ deudaId: z.coerce.number().int().positive() });

export async function registrarPagoAccion(_prev: EstadoCobro, formData: FormData): Promise<EstadoCobro> {
  const usuario = await exigirRol(["ADMIN", "CAJERO"]);
  const datos = PagoSchema.safeParse(Object.fromEntries(formData));
  if (!datos.success) return { error: "Deuda inválida" };
  try {
    const pago = await registrarPago(db, datos.data.deudaId, usuario.userId);
    refrescar();
    return { ok: `Cobrado ${formatearBs(pago.monto.toNumber())}` };
  } catch (e) {
    if (e instanceof ErrorNegocio) return { error: e.message };
    throw e;
  }
}
