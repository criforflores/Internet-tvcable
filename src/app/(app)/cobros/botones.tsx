"use client";

import { useActionState } from "react";
import { btnPrimario, btnSecundario } from "@/lib/estilos";
import { generarDeudasAccion, registrarPagoAccion, type EstadoCobro } from "./actions";

export function GenerarDeudas({ mes }: { mes: string }) {
  const [estado, accion, pendiente] = useActionState<EstadoCobro>(generarDeudasAccion, undefined);
  return (
    <form
      action={accion}
      onSubmit={(e) => {
        if (!confirm(`¿Generar las deudas de ${mes} para todos los contratos activos?`)) e.preventDefault();
      }}
      className="flex flex-wrap items-center gap-3"
    >
      <button type="submit" disabled={pendiente} className={btnPrimario}>
        {pendiente ? "Generando…" : `Generar deudas de ${mes}`}
      </button>
      {estado?.ok && <p role="status" className="text-sm text-green-800">{estado.ok}</p>}
    </form>
  );
}

export function Cobrar({ deudaId, etiqueta }: { deudaId: number; etiqueta: string }) {
  const [estado, accion, pendiente] = useActionState(registrarPagoAccion, undefined);
  return (
    <form
      action={accion}
      onSubmit={(e) => {
        if (!confirm(`¿Registrar el cobro de ${etiqueta}?`)) e.preventDefault();
      }}
      className="flex items-center justify-end gap-2"
    >
      <input type="hidden" name="deudaId" value={deudaId} />
      {estado?.error && <span role="alert" className="text-sm text-red-700">{estado.error}</span>}
      <button type="submit" disabled={pendiente} className={btnSecundario}>
        {pendiente ? "Cobrando…" : "Cobrar"}
      </button>
    </form>
  );
}
