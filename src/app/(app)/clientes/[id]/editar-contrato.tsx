"use client";

import { useActionState, useState } from "react";
import { btnPrimario, inputCls, labelCls } from "@/lib/estilos";
import { calcularPrecioContrato, formatearBs } from "@/lib/montos";
import { cambiarContratoAccion } from "./actions";

type PlanOpcion = { id: number; nombre: string; precio: number; activo: boolean };
type Props = {
  contratoId: number;
  planesInternet: PlanOpcion[];
  planesTv: PlanOpcion[];
  actual: { planInternetId: number | null; planTvId: number | null; descuento: number; precio: number; especial: boolean };
};

export function EditarContrato({ contratoId, planesInternet, planesTv, actual }: Props) {
  const [estado, accion, pendiente] = useActionState(cambiarContratoAccion, undefined);
  const [internetId, setInternetId] = useState(String(actual.planInternetId ?? ""));
  const [tvId, setTvId] = useState(String(actual.planTvId ?? ""));
  const [descuento, setDescuento] = useState(String(actual.descuento || ""));
  const [especial, setEspecial] = useState(actual.especial ? String(actual.precio) : "");
  const e = estado?.errores ?? {};
  const err = (c: string) => e[c]?.[0] && <p className="text-sm text-red-700">{e[c]?.[0]}</p>;

  let resumen: string;
  if (especial) {
    resumen = `${formatearBs(Number(especial) || 0)} (precio especial)`;
  } else {
    try {
      resumen = formatearBs(
        calcularPrecioContrato({
          precioInternet: planesInternet.find((p) => String(p.id) === internetId)?.precio,
          precioTv: planesTv.find((p) => String(p.id) === tvId)?.precio,
          descuento: Number(descuento) || 0,
        }),
      );
    } catch (err) {
      resumen = (err as Error).message;
    }
  }

  // Los planes dados de baja solo aparecen si este contrato ya los tiene.
  const opciones = (planes: PlanOpcion[], actualId: number | null) =>
    planes.filter((p) => p.activo || p.id === actualId);

  return (
    <details className="rounded-md border border-stone-200 bg-stone-50 px-3 py-2 sm:col-span-2">
      <summary className="cursor-pointer text-sm font-medium">Cambiar servicio o precio</summary>
      <form action={accion} className="mt-3 grid gap-3 sm:grid-cols-2">
        <input type="hidden" name="contratoId" value={contratoId} />
        <div className="space-y-1">
          <label htmlFor={`int-${contratoId}`} className={labelCls}>Internet</label>
          <select id={`int-${contratoId}`} name="planInternetId" value={internetId} onChange={(ev) => setInternetId(ev.target.value)} className={inputCls}>
            <option value="">Sin internet</option>
            {opciones(planesInternet, actual.planInternetId).map((p) => (
              <option key={p.id} value={p.id}>{p.nombre} · {formatearBs(p.precio)}</option>
            ))}
          </select>
          {err("planInternetId")}
        </div>
        <div className="space-y-1">
          <label htmlFor={`tv-${contratoId}`} className={labelCls}>TV cable</label>
          <select id={`tv-${contratoId}`} name="planTvId" value={tvId} onChange={(ev) => setTvId(ev.target.value)} className={inputCls}>
            <option value="">Sin TV</option>
            {opciones(planesTv, actual.planTvId).map((p) => (
              <option key={p.id} value={p.id}>{p.nombre} · {formatearBs(p.precio)}</option>
            ))}
          </select>
          {err("planTvId")}
        </div>
        <div className="space-y-1">
          <label htmlFor={`desc-${contratoId}`} className={labelCls}>Descuento mensual (Bs)</label>
          <input
            id={`desc-${contratoId}`}
            name="descuento"
            type="number"
            min="0"
            step="0.01"
            value={descuento}
            disabled={Boolean(especial)}
            onChange={(ev) => setDescuento(ev.target.value)}
            className={inputCls}
          />
          {err("descuento")}
        </div>
        <div className="space-y-1">
          <label htmlFor={`esp-${contratoId}`} className={labelCls}>Precio especial (Bs, opcional)</label>
          <input
            id={`esp-${contratoId}`}
            name="precioEspecial"
            type="number"
            min="0.01"
            step="0.01"
            value={especial}
            onChange={(ev) => setEspecial(ev.target.value)}
            placeholder="Vacío = según planes"
            className={inputCls}
          />
          {err("precioEspecial")}
        </div>
        <p className="text-sm sm:col-span-2">
          Nuevo precio mensual: <strong aria-live="polite">{resumen}</strong>. Las deudas ya generadas no cambian; se aplica
          desde la próxima mensualidad.
        </p>
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <button type="submit" disabled={pendiente} className={btnPrimario}>
            {pendiente ? "Guardando…" : "Guardar cambio"}
          </button>
          {estado?.ok && <span role="status" className="text-sm text-green-800">{estado.ok}</span>}
          {err("_")}
        </div>
      </form>
    </details>
  );
}
