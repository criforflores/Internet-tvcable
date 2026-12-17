import type { Metadata } from "next";
import Link from "next/link";
import { exigirRol } from "@/lib/dal";
import { db } from "@/lib/db";
import { formatearFechaBolivia, inicioDiaBolivia, nombrePeriodo, periodoBolivia } from "@/lib/fechas";
import { aBs, aCentavos, formatearBs } from "@/lib/montos";
import { listarDeudasPendientes, listarPagosDesde } from "@/lib/servicios/cobros";
import { inputCls, btnSecundario } from "@/lib/estilos";
import { Cobrar, GenerarDeudas } from "./botones";

export const metadata: Metadata = { title: "Cobros · RedCable" };

const concepto = (d: { tipo: string; periodo: string | null }) =>
  d.tipo === "INSTALACION" ? "Instalación" : `Mensualidad ${nombrePeriodo(d.periodo ?? "")}`;

const sumar = (montos: { toNumber(): number }[]) => aBs(montos.reduce((s, m) => s + aCentavos(m.toNumber()), 0));

export default async function CobrosPage({ searchParams }: PageProps<"/cobros">) {
  await exigirRol(["ADMIN", "CAJERO"]);
  const { q: qParam } = await searchParams;
  const q = typeof qParam === "string" ? qParam : "";
  const [pendientes, pagosHoy] = await Promise.all([
    listarDeudasPendientes(db, q),
    listarPagosDesde(db, inicioDiaBolivia()),
  ]);
  const mes = nombrePeriodo(periodoBolivia());

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <h1 className="text-2xl font-bold">Cobros</h1>
        <div className="rounded-lg border border-stone-200 bg-white p-4">
          <p className="mb-3 text-sm text-stone-600">
            Crea la mensualidad de {mes} para cada contrato activo instalado antes de este mes (en el mes de la
            instalación solo se cobra la instalación). Puedes pulsarlo de nuevo sin crear duplicados.
          </p>
          <GenerarDeudas mes={mes} />
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-lg font-semibold">
            Deudas pendientes{" "}
            <span className="font-normal text-stone-600">
              · {pendientes.length} · {formatearBs(sumar(pendientes.map((d) => d.monto)))}
            </span>
          </h2>
          <form className="flex gap-2" role="search">
            <input name="q" defaultValue={q} placeholder="Cliente o CI" aria-label="Buscar por cliente o CI" className={inputCls} />
            <button type="submit" className={btnSecundario}>Buscar</button>
          </form>
        </div>
        {pendientes.length === 0 ? (
          <p className="text-stone-600">{q ? `Sin deudas pendientes para «${q}».` : "No hay deudas pendientes."}</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-stone-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-stone-100 text-stone-600">
                <tr>
                  <th className="px-3 py-2 font-medium">Cliente</th>
                  <th className="px-3 py-2 font-medium">CI</th>
                  <th className="px-3 py-2 font-medium">Concepto</th>
                  <th className="px-3 py-2 text-right font-medium">Monto</th>
                  <th className="px-3 py-2"><span className="sr-only">Acción</span></th>
                </tr>
              </thead>
              <tbody>
                {pendientes.map((d) => {
                  const monto = formatearBs(d.monto.toNumber());
                  return (
                    <tr key={d.id} className="border-t border-stone-200">
                      <td className="px-3 py-2">
                        <Link href={`/clientes/${d.contrato.cliente.id}`} className="font-medium hover:underline">
                          {d.contrato.cliente.nombre}
                        </Link>
                      </td>
                      <td className="px-3 py-2">{d.contrato.cliente.ci}</td>
                      <td className="px-3 py-2">{concepto(d)}</td>
                      <td className="px-3 py-2 text-right">{monto}</td>
                      <td className="px-3 py-2">
                        <Cobrar deudaId={d.id} etiqueta={`${monto} de ${d.contrato.cliente.nombre} (${concepto(d)})`} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">
          Cobrado hoy <span className="font-normal text-stone-600">· {formatearBs(sumar(pagosHoy.map((p) => p.monto)))}</span>
        </h2>
        {pagosHoy.length === 0 ? (
          <p className="text-stone-600">Todavía no hay cobros hoy.</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-stone-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-stone-100 text-stone-600">
                <tr>
                  <th className="px-3 py-2 font-medium">Hora</th>
                  <th className="px-3 py-2 font-medium">Cliente</th>
                  <th className="px-3 py-2 font-medium">Concepto</th>
                  <th className="px-3 py-2 text-right font-medium">Monto</th>
                  <th className="px-3 py-2 font-medium">Cobró</th>
                </tr>
              </thead>
              <tbody>
                {pagosHoy.map((p) => (
                  <tr key={p.id} className="border-t border-stone-200">
                    <td className="px-3 py-2">
                      {p.fecha.toLocaleTimeString("es-BO", { timeZone: "America/La_Paz", hour: "2-digit", minute: "2-digit" })}
                    </td>
                    <td className="px-3 py-2">{p.deuda.contrato.cliente.nombre}</td>
                    <td className="px-3 py-2">{concepto(p.deuda)}</td>
                    <td className="px-3 py-2 text-right">{formatearBs(p.monto.toNumber())}</td>
                    <td className="px-3 py-2">{p.usuario.nombre}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="text-xs text-stone-500">Fecha: {formatearFechaBolivia(new Date())}</p>
      </section>
    </div>
  );
}
