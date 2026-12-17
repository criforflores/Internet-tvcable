"use client";

import { useActionState } from "react";
import { btnPrimario, btnSecundario } from "@/lib/estilos";
import { asignarTecnicoAccion, completarInstalacionAccion } from "./actions";

type Props = {
  instalacionId: number;
  tecnicoId: number | null;
  tecnicos: { id: number; nombre: string }[];
};

const campo = "rounded-md border border-stone-300 bg-white px-2 py-1.5 text-sm";

export function AccionesInstalacion({ instalacionId, tecnicoId, tecnicos }: Props) {
  const [asig, asignar, asignando] = useActionState(asignarTecnicoAccion, undefined);
  const [comp, completar, completando] = useActionState(completarInstalacionAccion, undefined);
  const error = comp?.error ?? asig?.error;

  return (
    <div className="space-y-2">
      <form action={asignar} className="flex flex-wrap items-center gap-2">
        <input type="hidden" name="instalacionId" value={instalacionId} />
        <select
          name="tecnicoId"
          defaultValue={tecnicoId ?? ""}
          aria-label="Técnico"
          className={campo}
          key={tecnicoId ?? "ninguno"}
        >
          <option value="">Sin técnico</option>
          {tecnicos.map((t) => (
            <option key={t.id} value={t.id}>{t.nombre}</option>
          ))}
        </select>
        <button type="submit" disabled={asignando} className={btnSecundario}>
          Asignar
        </button>
      </form>
      <form action={completar} className="flex flex-wrap items-center gap-2">
        <input type="hidden" name="instalacionId" value={instalacionId} />
        <label className="sr-only" htmlFor={`costo-${instalacionId}`}>Costo de instalación (Bs)</label>
        <input
          id={`costo-${instalacionId}`}
          name="costo"
          type="number"
          min="0"
          step="0.01"
          required
          placeholder="Costo Bs"
          className={`${campo} w-28`}
        />
        <button type="submit" disabled={completando || !tecnicoId} className={btnPrimario} title={tecnicoId ? undefined : "Asigna un técnico primero"}>
          Marcar realizada
        </button>
      </form>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </div>
  );
}
