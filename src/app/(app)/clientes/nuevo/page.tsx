import type { Metadata } from "next";
import { exigirRol } from "@/lib/dal";
import { db } from "@/lib/db";
import { diaBolivia, fechaMaximaInstalacion } from "@/lib/fechas";
import { NuevoClienteForm } from "./nuevo-cliente-form";

export const metadata: Metadata = { title: "Nuevo cliente · RedCable" };

export default async function NuevoClientePage() {
  await exigirRol(["ADMIN", "REGISTRO"]);
  const [planes, tecnicos] = await Promise.all([
    db.plan.findMany({ where: { activo: true }, orderBy: [{ tipo: "asc" }, { precioMensual: "asc" }] }),
    db.tecnico.findMany({ orderBy: { nombre: "asc" }, select: { id: true, nombre: true } }),
  ]);
  const opcion = (p: (typeof planes)[number]) => ({ id: p.id, nombre: p.nombre, precio: p.precioMensual.toNumber() });

  return (
    <div className="max-w-3xl space-y-5">
      <h1 className="text-2xl font-bold">Nuevo cliente</h1>
      <NuevoClienteForm
        planesInternet={planes.filter((p) => p.tipo === "INTERNET").map(opcion)}
        planesTv={planes.filter((p) => p.tipo === "TV").map(opcion)}
        tecnicos={tecnicos}
        fechaMin={diaBolivia()}
        fechaMax={fechaMaximaInstalacion()}
      />
    </div>
  );
}
