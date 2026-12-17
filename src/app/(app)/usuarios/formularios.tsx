"use client";

import { useActionState } from "react";
import { btnPrimario, btnSecundario, inputCls, labelCls } from "@/lib/estilos";
import { ETIQUETA_ROL, ROLES, type Rol } from "@/lib/permisos";
import { cambiarUsuarioAccion, crearUsuarioAccion } from "./actions";

export function NuevoUsuarioForm() {
  const [estado, accion, pendiente] = useActionState(crearUsuarioAccion, undefined);
  const v = estado?.valores ?? {};
  const e = estado?.errores ?? {};
  const err = (c: string) => e[c]?.[0] && <p className="text-sm text-red-700">{e[c]?.[0]}</p>;

  return (
    <form
      action={accion}
      key={estado?.ok ?? JSON.stringify(v)}
      className="grid gap-3 rounded-lg border border-stone-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      <div className="space-y-1">
        <label htmlFor="u-nombre" className={labelCls}>Nombre</label>
        <input id="u-nombre" name="nombre" required defaultValue={v.nombre} className={inputCls} />
        {err("nombre")}
      </div>
      <div className="space-y-1">
        <label htmlFor="u-email" className={labelCls}>Correo</label>
        <input id="u-email" name="email" type="email" required defaultValue={v.email} className={inputCls} />
        {err("email")}
      </div>
      <div className="space-y-1">
        <label htmlFor="u-password" className={labelCls}>Contraseña inicial</label>
        <input id="u-password" name="password" type="password" minLength={8} required autoComplete="new-password" className={inputCls} />
        {err("password")}
      </div>
      <div className="space-y-1">
        <label htmlFor="u-rol" className={labelCls}>Rol</label>
        <select id="u-rol" name="rol" required defaultValue={v.rol ?? ""} className={inputCls}>
          <option value="" disabled>Elegir…</option>
          {ROLES.map((r) => (
            <option key={r} value={r}>{ETIQUETA_ROL[r]}</option>
          ))}
        </select>
        {err("rol")}
      </div>
      <div className="flex items-center gap-3 sm:col-span-2 lg:col-span-4">
        <button type="submit" disabled={pendiente} className={btnPrimario}>
          {pendiente ? "Creando…" : "Crear usuario"}
        </button>
        {estado?.ok && <span role="status" className="text-sm text-green-800">{estado.ok}</span>}
      </div>
    </form>
  );
}

export function AccionesUsuario({ id, rol, activo, esYo }: { id: number; rol: Rol; activo: boolean; esYo: boolean }) {
  const [estadoRol, cambiarRol, cambiandoRol] = useActionState(cambiarUsuarioAccion, undefined);
  const [estadoAct, cambiarActivo, cambiandoAct] = useActionState(cambiarUsuarioAccion, undefined);
  const error = estadoRol?.error ?? estadoAct?.error;

  if (esYo) return <p className="text-right text-sm text-stone-500">Tu cuenta</p>;

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <form action={cambiarRol} className="flex items-center gap-2">
        <input type="hidden" name="id" value={id} />
        <select
          name="rol"
          defaultValue={rol}
          key={rol}
          aria-label="Rol"
          disabled={cambiandoRol}
          onChange={(ev) => ev.currentTarget.form?.requestSubmit()}
          className="rounded-md border border-stone-300 bg-white px-2 py-1.5 text-sm"
        >
          {ROLES.map((r) => (
            <option key={r} value={r}>{ETIQUETA_ROL[r]}</option>
          ))}
        </select>
      </form>
      <form action={cambiarActivo}>
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="activo" value={activo ? "false" : "true"} />
        <button type="submit" disabled={cambiandoAct} className={btnSecundario}>
          {activo ? "Desactivar" : "Reactivar"}
        </button>
      </form>
      {error && <span role="alert" className="w-full text-right text-sm text-red-700">{error}</span>}
    </div>
  );
}
