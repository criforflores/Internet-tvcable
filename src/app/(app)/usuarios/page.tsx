import type { Metadata } from "next";
import { exigirRol } from "@/lib/dal";
import { db } from "@/lib/db";
import { ETIQUETA_ROL } from "@/lib/permisos";
import { AccionesUsuario, NuevoUsuarioForm } from "./formularios";

export const metadata: Metadata = { title: "Usuarios · RedCable" };

export default async function UsuariosPage() {
  const yo = await exigirRol(["ADMIN"]);
  const usuarios = await db.usuario.findMany({
    orderBy: [{ activo: "desc" }, { nombre: "asc" }],
    select: { id: true, nombre: true, email: true, rol: true, activo: true },
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Usuarios</h1>
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Nuevo usuario</h2>
        <NuevoUsuarioForm />
      </section>
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Empleados</h2>
        <div className="overflow-x-auto rounded-lg border border-stone-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-stone-100 text-stone-600">
              <tr>
                <th className="px-3 py-2 font-medium">Nombre</th>
                <th className="px-3 py-2 font-medium">Correo</th>
                <th className="px-3 py-2 font-medium">Rol</th>
                <th className="px-3 py-2 font-medium">Estado</th>
                <th className="px-3 py-2"><span className="sr-only">Acciones</span></th>
              </tr>
            </thead>
            <tbody>
              {usuarios.map((u) => (
                <tr key={u.id} className={`border-t border-stone-200 ${u.activo ? "" : "text-stone-400"}`}>
                  <td className="px-3 py-2 font-medium">{u.nombre}</td>
                  <td className="px-3 py-2">{u.email}</td>
                  <td className="px-3 py-2">{ETIQUETA_ROL[u.rol]}</td>
                  <td className="px-3 py-2">{u.activo ? "Activo" : "Inactivo"}</td>
                  <td className="px-3 py-2">
                    <AccionesUsuario id={u.id} rol={u.rol} activo={u.activo} esYo={u.id === yo.userId} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
