import type { Metadata } from "next";
import Link from "next/link";
import { exigirRol } from "@/lib/dal";
import { db } from "@/lib/db";
import { diaBolivia, formatearDia, formatearFechaBolivia } from "@/lib/fechas";
import { formatearBs } from "@/lib/montos";
import { listarInstalaciones } from "@/lib/servicios/clientes";
import { AccionesInstalacion } from "./acciones-instalacion";

export const metadata: Metadata = { title: "Instalaciones · RedCable" };

const servicios = (c: { planInternet: { nombre: string } | null; planTv: { nombre: string } | null }) =>
  [c.planInternet?.nombre, c.planTv?.nombre].filter(Boolean).join(" + ");

export default async function InstalacionesPage() {
  await exigirRol(["ADMIN", "REGISTRO"]);
  const [[pendientes, realizadas], tecnicos] = await Promise.all([
    listarInstalaciones(db),
    db.tecnico.findMany({ orderBy: { nombre: "asc" }, select: { id: true, nombre: true } }),
  ]);
  const hoy = diaBolivia();

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <h1 className="text-2xl font-bold">Instalaciones pendientes</h1>
        {pendientes.length === 0 ? (
          <p className="text-stone-600">No hay instalaciones pendientes.</p>
        ) : (
          <ul className="space-y-3">
            {pendientes.map((i) => {
              const dia = i.fechaProgramada.toISOString().slice(0, 10);
              const atrasada = dia < hoy;
              return (
                <li key={i.id} className="grid gap-4 rounded-lg border border-stone-200 bg-white p-4 md:grid-cols-[1fr_auto]">
                  <div className="space-y-1 text-sm">
                    <p className="flex flex-wrap items-center gap-2">
                      <span className={`rounded px-2 py-0.5 font-medium ${atrasada ? "bg-red-50 text-red-800" : dia === hoy ? "bg-amber-50 text-amber-900" : "bg-stone-100"}`}>
                        {formatearDia(i.fechaProgramada)}
                        {atrasada ? " · atrasada" : dia === hoy ? " · hoy" : ""}
                      </span>
                      <Link href={`/clientes/${i.contrato.cliente.id}`} className="font-semibold hover:underline">
                        {i.contrato.cliente.nombre}
                      </Link>
                    </p>
                    <p>{servicios(i.contrato)}</p>
                    <p className="text-stone-600">
                      {i.contrato.cliente.referenciaUbicacion} · Tel. {i.contrato.cliente.telefono}
                    </p>
                  </div>
                  <AccionesInstalacion instalacionId={i.id} tecnicoId={i.tecnicoId} tecnicos={tecnicos} />
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Últimas realizadas</h2>
        {realizadas.length === 0 ? (
          <p className="text-stone-600">Todavía no hay instalaciones realizadas.</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-stone-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-stone-100 text-stone-600">
                <tr>
                  <th className="px-3 py-2 font-medium">Fecha</th>
                  <th className="px-3 py-2 font-medium">Cliente</th>
                  <th className="px-3 py-2 font-medium">Servicios</th>
                  <th className="px-3 py-2 font-medium">Técnico</th>
                  <th className="px-3 py-2 text-right font-medium">Costo</th>
                </tr>
              </thead>
              <tbody>
                {realizadas.map((i) => (
                  <tr key={i.id} className="border-t border-stone-200">
                    <td className="px-3 py-2">{i.fechaRealizada ? formatearFechaBolivia(i.fechaRealizada) : "—"}</td>
                    <td className="px-3 py-2">
                      <Link href={`/clientes/${i.contrato.cliente.id}`} className="hover:underline">{i.contrato.cliente.nombre}</Link>
                    </td>
                    <td className="px-3 py-2">{servicios(i.contrato)}</td>
                    <td className="px-3 py-2">{i.tecnico?.nombre ?? "—"}</td>
                    <td className="px-3 py-2 text-right">{i.costo != null ? formatearBs(i.costo.toNumber()) : "—"}</td>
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
