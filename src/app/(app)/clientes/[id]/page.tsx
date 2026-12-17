import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirRol } from "@/lib/dal";
import { db } from "@/lib/db";
import { formatearDia, formatearFechaBolivia } from "@/lib/fechas";
import { formatearBs, totalPendiente } from "@/lib/montos";
import { obtenerCliente } from "@/lib/servicios/clientes";
import { EditarContrato } from "./editar-contrato";

export const metadata: Metadata = { title: "Cliente · RedCable" };

function Estado({ ok, si, no }: { ok: boolean; si: string; no: string }) {
  return ok ? (
    <span className="rounded bg-green-50 px-2 py-0.5 text-green-800">{si}</span>
  ) : (
    <span className="rounded bg-amber-50 px-2 py-0.5 text-amber-900">{no}</span>
  );
}

export default async function ClientePage({ params, searchParams }: PageProps<"/clientes/[id]">) {
  const usuario = await exigirRol(["ADMIN", "REGISTRO", "CAJERO"]);
  const { id } = await params;
  const { nuevo } = await searchParams;
  const clienteId = Number(id);
  if (!Number.isInteger(clienteId) || clienteId <= 0) notFound();
  const cliente = await obtenerCliente(db, clienteId);
  if (!cliente) notFound();

  const esAdmin = usuario.rol === "ADMIN";
  const planes = esAdmin
    ? (await db.plan.findMany({ orderBy: { precioMensual: "asc" } })).map((p) => ({
        id: p.id,
        tipo: p.tipo,
        nombre: p.nombre,
        precio: p.precioMensual.toNumber(),
        activo: p.activo,
      }))
    : [];

  const deudas = cliente.contratos.flatMap((c) => c.deudas);
  const pendiente = totalPendiente(deudas.map((d) => ({ monto: d.monto.toNumber(), estado: d.estado })));
  const pagos = deudas
    .filter((d) => d.pago)
    .map((d) => ({ ...d.pago!, deuda: d }))
    .sort((a, b) => b.fecha.getTime() - a.fecha.getTime());

  return (
    <div className="space-y-6">
      <Link href="/clientes" className="text-sm text-stone-600 hover:underline">← Clientes</Link>

      {nuevo === "1" && (
        <p role="status" className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-900">
          Cliente registrado y su instalación quedó agendada.
        </p>
      )}

      <section className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{cliente.nombre}</h1>
          <p className="text-stone-600">CI {cliente.ci} · Tel. {cliente.telefono}</p>
          <p className="text-stone-600">{cliente.referenciaUbicacion}</p>
          <p className="text-sm text-stone-500">Registrado el {formatearFechaBolivia(cliente.fechaRegistro)}</p>
        </div>
        <div className="rounded-lg border border-stone-200 bg-white px-4 py-3 text-right">
          <p className="text-sm text-stone-600">Deuda pendiente</p>
          <p className={`text-2xl font-bold ${pendiente > 0 ? "text-red-800" : "text-green-800"}`}>
            {pendiente > 0 ? formatearBs(pendiente) : "Al día"}
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Servicios contratados</h2>
        {cliente.contratos.map((c) => (
          <div key={c.id} className="grid gap-3 rounded-lg border border-stone-200 bg-white p-4 sm:grid-cols-2">
            <div className="space-y-1 text-sm">
              <p>
                <span className="font-medium">
                  {[c.planInternet?.nombre, c.planTv?.nombre].filter(Boolean).join(" + ")}
                </span>{" "}
                <Estado ok={c.estado === "ACTIVO"} si="Activo" no="Inactivo" />
              </p>
              <p>
                Precio mensual: <strong>{formatearBs(c.precioAcordado.toNumber())}</strong>
                {c.descuento.toNumber() > 0 && <> (descuento {formatearBs(c.descuento.toNumber())})</>}
                {c.precioEspecial && (
                  <span className="ml-1 rounded bg-violet-50 px-1.5 py-0.5 text-xs text-violet-800">Precio especial</span>
                )}
              </p>
              <p className="text-stone-500">Alta: {formatearFechaBolivia(c.fechaAlta)}</p>
            </div>
            {c.instalacion && (
              <div className="space-y-1 text-sm">
                <p>
                  Instalación{" "}
                  <Estado ok={c.instalacion.estado === "REALIZADA"} si="Realizada" no="Pendiente" />
                </p>
                <p>Programada: {formatearDia(c.instalacion.fechaProgramada)}</p>
                <p>Técnico: {c.instalacion.tecnico?.nombre ?? "sin asignar"}</p>
                {c.instalacion.fechaRealizada && (
                  <p>
                    Realizada el {formatearFechaBolivia(c.instalacion.fechaRealizada)}
                    {c.instalacion.costo != null && <> · costo {formatearBs(c.instalacion.costo.toNumber())}</>}
                  </p>
                )}
              </div>
            )}
            {esAdmin && (
              <EditarContrato
                key={`${c.planInternetId}-${c.planTvId}-${c.precioAcordado}`}
                contratoId={c.id}
                planesInternet={planes.filter((p) => p.tipo === "INTERNET")}
                planesTv={planes.filter((p) => p.tipo === "TV")}
                actual={{
                  planInternetId: c.planInternetId,
                  planTvId: c.planTvId,
                  descuento: c.descuento.toNumber(),
                  precio: c.precioAcordado.toNumber(),
                  especial: c.precioEspecial,
                }}
              />
            )}
          </div>
        ))}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Deudas</h2>
        {deudas.length === 0 ? (
          <p className="text-stone-600">Sin deudas registradas.</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-stone-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-stone-100 text-stone-600">
                <tr>
                  <th className="px-3 py-2 font-medium">Concepto</th>
                  <th className="px-3 py-2 font-medium">Periodo</th>
                  <th className="px-3 py-2 text-right font-medium">Monto</th>
                  <th className="px-3 py-2 font-medium">Estado</th>
                </tr>
              </thead>
              <tbody>
                {deudas.map((d) => (
                  <tr key={d.id} className="border-t border-stone-200">
                    <td className="px-3 py-2">{d.tipo === "INSTALACION" ? "Instalación" : "Mensualidad"}</td>
                    <td className="px-3 py-2">{d.periodo ?? "—"}</td>
                    <td className="px-3 py-2 text-right">{formatearBs(d.monto.toNumber())}</td>
                    <td className="px-3 py-2"><Estado ok={d.estado === "PAGADA"} si="Pagada" no="Pendiente" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Pagos</h2>
        {pagos.length === 0 ? (
          <p className="text-stone-600">Sin pagos registrados.</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-stone-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-stone-100 text-stone-600">
                <tr>
                  <th className="px-3 py-2 font-medium">Fecha</th>
                  <th className="px-3 py-2 font-medium">Concepto</th>
                  <th className="px-3 py-2 text-right font-medium">Monto</th>
                  <th className="px-3 py-2 font-medium">Cobró</th>
                </tr>
              </thead>
              <tbody>
                {pagos.map((p) => (
                  <tr key={p.id} className="border-t border-stone-200">
                    <td className="px-3 py-2">{formatearFechaBolivia(p.fecha)}</td>
                    <td className="px-3 py-2">
                      {p.deuda.tipo === "INSTALACION" ? "Instalación" : `Mensualidad ${p.deuda.periodo}`}
                    </td>
                    <td className="px-3 py-2 text-right">{formatearBs(p.monto.toNumber())}</td>
                    <td className="px-3 py-2">{p.usuario.nombre}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
