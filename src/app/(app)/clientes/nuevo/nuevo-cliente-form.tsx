"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { btnPrimario, btnSecundario, inputCls, labelCls } from "@/lib/estilos";
import { calcularPrecioContrato, formatearBs } from "@/lib/montos";
import { crearCliente } from "./actions";

type PlanOpcion = { id: number; nombre: string; precio: number };
type Props = {
  planesInternet: PlanOpcion[];
  planesTv: PlanOpcion[];
  tecnicos: { id: number; nombre: string }[];
  fechaMin: string;
  fechaMax: string;
};

function ErrorCampo({ mensajes }: { mensajes?: string[] }) {
  return mensajes?.length ? <p className="text-sm text-red-700">{mensajes[0]}</p> : null;
}

export function NuevoClienteForm(props: Props) {
  const [estado, accion, pendiente] = useActionState(crearCliente, undefined);
  const v = estado?.valores ?? {};
  // Tras cada envío React restablece el formulario; con la key se vuelve a montar con
  // lo que el usuario envió (los <select> no actualizan su defaultValue después de montarse).
  return (
    <Campos
      key={JSON.stringify(v)}
      {...props}
      accion={accion}
      pendiente={pendiente}
      valores={v}
      errores={estado?.errores ?? {}}
      mensaje={estado?.mensaje}
    />
  );
}

type CamposProps = Props & {
  accion: (formData: FormData) => void;
  pendiente: boolean;
  valores: Record<string, string>;
  errores: Partial<Record<string, string[]>>;
  mensaje?: string;
};

function Campos({ planesInternet, planesTv, tecnicos, fechaMin, fechaMax, accion, pendiente, valores: v, errores: e, mensaje }: CamposProps) {
  const [internetId, setInternetId] = useState(v.planInternetId ?? "");
  const [tvId, setTvId] = useState(v.planTvId ?? "");
  const [descuento, setDescuento] = useState(v.descuento ?? "");

  const precioInternet = planesInternet.find((p) => String(p.id) === internetId)?.precio;
  const precioTv = planesTv.find((p) => String(p.id) === tvId)?.precio;
  let resumen: string;
  try {
    resumen = formatearBs(calcularPrecioContrato({ precioInternet, precioTv, descuento: Number(descuento) || 0 }));
  } catch (err) {
    resumen = (err as Error).message;
  }

  return (
    <form action={accion} className="space-y-6">
      {mensaje && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
          {mensaje}
        </p>
      )}

      <fieldset className="grid gap-4 rounded-lg border border-stone-200 bg-white p-4 sm:grid-cols-2">
        <legend className="px-1 font-semibold">Cliente</legend>
        <div className="space-y-1 sm:col-span-2">
          <label htmlFor="nombre" className={labelCls}>Nombre completo</label>
          <input id="nombre" name="nombre" required defaultValue={v.nombre} className={inputCls} />
          <ErrorCampo mensajes={e.nombre} />
        </div>
        <div className="space-y-1">
          <label htmlFor="ci" className={labelCls}>CI</label>
          <input id="ci" name="ci" required defaultValue={v.ci} className={inputCls} />
          <ErrorCampo mensajes={e.ci} />
        </div>
        <div className="space-y-1">
          <label htmlFor="telefono" className={labelCls}>Teléfono</label>
          <input id="telefono" name="telefono" inputMode="numeric" required defaultValue={v.telefono} className={inputCls} />
          <ErrorCampo mensajes={e.telefono} />
        </div>
        <div className="space-y-1 sm:col-span-2">
          <label htmlFor="referenciaUbicacion" className={labelCls}>Referencia de ubicación</label>
          <textarea
            id="referenciaUbicacion"
            name="referenciaUbicacion"
            rows={2}
            required
            defaultValue={v.referenciaUbicacion}
            className={inputCls}
          />
          <ErrorCampo mensajes={e.referenciaUbicacion} />
        </div>
      </fieldset>

      <fieldset className="grid gap-4 rounded-lg border border-stone-200 bg-white p-4 sm:grid-cols-2">
        <legend className="px-1 font-semibold">Servicios</legend>
        <div className="space-y-1">
          <label htmlFor="planInternetId" className={labelCls}>Internet</label>
          <select id="planInternetId" name="planInternetId" defaultValue={v.planInternetId ?? ""} onChange={(ev) => setInternetId(ev.target.value)} className={inputCls}>
            <option value="">Sin internet</option>
            {planesInternet.map((p) => (
              <option key={p.id} value={p.id}>{p.nombre} · {formatearBs(p.precio)}</option>
            ))}
          </select>
          <ErrorCampo mensajes={e.planInternetId} />
        </div>
        <div className="space-y-1">
          <label htmlFor="planTvId" className={labelCls}>TV cable</label>
          <select id="planTvId" name="planTvId" defaultValue={v.planTvId ?? ""} onChange={(ev) => setTvId(ev.target.value)} className={inputCls}>
            <option value="">Sin TV</option>
            {planesTv.map((p) => (
              <option key={p.id} value={p.id}>{p.nombre} · {formatearBs(p.precio)}</option>
            ))}
          </select>
          <ErrorCampo mensajes={e.planTvId} />
        </div>
        <div className="space-y-1">
          <label htmlFor="descuento" className={labelCls}>Descuento mensual (Bs, opcional)</label>
          <input
            id="descuento"
            name="descuento"
            type="number"
            min="0"
            step="0.01"
            defaultValue={v.descuento}
            onChange={(ev) => setDescuento(ev.target.value)}
            className={inputCls}
          />
          <ErrorCampo mensajes={e.descuento} />
        </div>
        <div className="space-y-1">
          <span className={labelCls}>Precio mensual</span>
          <p className="py-2 text-lg font-semibold" aria-live="polite">{resumen}</p>
        </div>
      </fieldset>

      <fieldset className="grid gap-4 rounded-lg border border-stone-200 bg-white p-4 sm:grid-cols-2">
        <legend className="px-1 font-semibold">Instalación</legend>
        <div className="space-y-1">
          <label htmlFor="fechaProgramada" className={labelCls}>Fecha (máximo 2 días)</label>
          <input
            id="fechaProgramada"
            name="fechaProgramada"
            type="date"
            required
            min={fechaMin}
            max={fechaMax}
            defaultValue={v.fechaProgramada ?? fechaMin}
            className={inputCls}
          />
          <ErrorCampo mensajes={e.fechaProgramada} />
        </div>
        <div className="space-y-1">
          <label htmlFor="tecnicoId" className={labelCls}>Técnico</label>
          <select id="tecnicoId" name="tecnicoId" defaultValue={v.tecnicoId ?? ""} className={inputCls}>
            <option value="">Asignar después</option>
            {tecnicos.map((t) => (
              <option key={t.id} value={t.id}>{t.nombre}</option>
            ))}
          </select>
          <ErrorCampo mensajes={e.tecnicoId} />
        </div>
      </fieldset>

      <div className="flex gap-3">
        <button type="submit" disabled={pendiente} className={btnPrimario}>
          {pendiente ? "Guardando…" : "Registrar cliente"}
        </button>
        <Link href="/clientes" className={btnSecundario}>Cancelar</Link>
      </div>
    </form>
  );
}
