"use client";

import { useActionState } from "react";
import { btnSecundario } from "@/lib/estilos";
import { guardarPlan } from "./actions";

type Props = { id: number; precio: number; activo: boolean };

export function PlanForm({ id, precio, activo }: Props) {
  const [estado, accion, pendiente] = useActionState(guardarPlan, undefined);
  return (
    <form action={accion} className="flex flex-wrap items-center gap-3">
      <input type="hidden" name="id" value={id} />
      <label className="flex items-center gap-2 text-sm">
        <span>Bs</span>
        <input
          name="precioMensual"
          type="number"
          min="0.01"
          step="0.01"
          required
          defaultValue={precio}
          aria-label="Precio mensual"
          className="w-28 rounded-md border border-stone-300 bg-white px-2 py-1.5"
        />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="activo" defaultChecked={activo} className="size-4" />
        Disponible
      </label>
      <button type="submit" disabled={pendiente} className={btnSecundario}>
        {pendiente ? "Guardando…" : "Guardar"}
      </button>
      {estado?.ok && <span role="status" className="text-sm text-green-800">{estado.ok}</span>}
      {estado?.error && <span role="alert" className="text-sm text-red-700">{estado.error}</span>}
    </form>
  );
}
