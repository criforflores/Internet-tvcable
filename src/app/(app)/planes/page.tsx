import type { Metadata } from "next";
import { exigirRol } from "@/lib/dal";
import { db } from "@/lib/db";
import { PlanForm } from "./plan-form";

const contratos = (n: number) => (n === 1 ? "1 contrato activo" : `${n} contratos activos`);

export const metadata: Metadata = { title: "Planes · RedCable" };

export default async function PlanesPage() {
  await exigirRol(["ADMIN"]);
  const planes = await db.plan.findMany({
    orderBy: [{ tipo: "asc" }, { precioMensual: "asc" }],
    include: { _count: { select: { contratosInternet: { where: { estado: "ACTIVO" } }, contratosTv: { where: { estado: "ACTIVO" } } } } },
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Planes</h1>
        <p className="text-sm text-stone-600">
          El nuevo precio se aplica a los contratos que se registren después. Los contratos existentes conservan su
          precio acordado y las deudas ya generadas no cambian.
        </p>
      </div>
      <ul className="divide-y divide-stone-200 rounded-lg border border-stone-200 bg-white">
        {planes.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div>
              <p className="font-medium">
                {p.nombre}{" "}
                <span className="rounded bg-stone-100 px-1.5 py-0.5 text-xs text-stone-600">
                  {p.tipo === "TV" ? "TV" : "Internet"}
                </span>
              </p>
              <p className="text-sm text-stone-600">
                {p.detalle} · {contratos(p._count.contratosInternet + p._count.contratosTv)}
              </p>
            </div>
            <PlanForm id={p.id} precio={p.precioMensual.toNumber()} activo={p.activo} />
          </li>
        ))}
      </ul>
    </div>
  );
}
