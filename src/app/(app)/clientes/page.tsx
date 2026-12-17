import type { Metadata } from "next";
import Link from "next/link";
import { listarClientes } from "@/lib/clientes";
import { exigirRol } from "@/lib/dal";
import { formatearBs } from "@/lib/montos";
import { puedeAcceder } from "@/lib/permisos";

export const metadata: Metadata = { title: "Clientes · RedCable" };

export default async function ClientesPage({ searchParams }: PageProps<"/clientes">) {
  const usuario = await exigirRol(["ADMIN", "REGISTRO", "CAJERO"]);
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : "";
  const denegado = params.denegado === "1";
  const clientes = await listarClientes(q);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Clientes</h1>
        {puedeAcceder(usuario.rol, "/clientes/nuevo") && (
          <Link href="/clientes/nuevo" className="rounded-md bg-stone-900 px-3 py-2 text-sm font-medium text-white">
            Nuevo cliente
          </Link>
        )}
      </div>

      {denegado && (
        <p role="alert" className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Tu rol no tiene acceso a esa pantalla.
        </p>
      )}

      <form className="flex gap-2" role="search">
        <input
          name="q"
          defaultValue={q}
          placeholder="Buscar por nombre o CI"
          aria-label="Buscar por nombre o CI"
          className="w-full max-w-md rounded-md border border-stone-300 bg-white px-3 py-2 outline-none focus:border-stone-900"
        />
        <button type="submit" className="rounded-md border border-stone-300 bg-white px-3 py-2 text-sm hover:bg-stone-100">
          Buscar
        </button>
      </form>

      {clientes.length === 0 ? (
        <p className="text-stone-600">{q ? `No hay clientes que coincidan con «${q}».` : "Aún no hay clientes registrados."}</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-stone-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-stone-100 text-stone-600">
              <tr>
                <th className="px-3 py-2 font-medium">Nombre</th>
                <th className="px-3 py-2 font-medium">CI</th>
                <th className="px-3 py-2 font-medium">Teléfono</th>
                <th className="px-3 py-2 font-medium">Servicios</th>
                <th className="px-3 py-2 text-right font-medium">Deuda</th>
              </tr>
            </thead>
            <tbody>
              {clientes.map((c) => (
                <tr key={c.id} className="border-t border-stone-200">
                  <td className="px-3 py-2">
                    <Link href={`/clientes/${c.id}`} className="font-medium underline-offset-2 hover:underline">
                      {c.nombre}
                    </Link>
                  </td>
                  <td className="px-3 py-2">{c.ci}</td>
                  <td className="px-3 py-2">{c.telefono}</td>
                  <td className="px-3 py-2">{c.servicios.join(" + ") || "—"}</td>
                  <td className="px-3 py-2 text-right">
                    {c.deudaPendiente > 0 ? (
                      <span className="rounded bg-red-50 px-2 py-0.5 font-medium text-red-800">
                        {formatearBs(c.deudaPendiente)} ({c.deudasPendientes})
                      </span>
                    ) : (
                      <span className="rounded bg-green-50 px-2 py-0.5 text-green-800">Al día</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
