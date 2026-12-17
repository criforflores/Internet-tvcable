import Link from "next/link";
import { exigirRol } from "@/lib/dal";
import { ETIQUETA_ROL, menuPara } from "@/lib/permisos";
import { cerrarSesion } from "../login/actions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const usuario = await exigirRol();

  return (
    <div className="min-h-dvh">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link href="/clientes" className="text-lg font-bold">
            RedCable
          </Link>
          <nav className="flex flex-wrap gap-4 text-sm">
            {menuPara(usuario.rol).map((m) => (
              <Link key={m.href} href={m.href} className="text-stone-700 hover:text-stone-950">
                {m.etiqueta}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <span className="text-stone-600">
              {usuario.nombre} · {ETIQUETA_ROL[usuario.rol]}
            </span>
            <form action={cerrarSesion}>
              <button type="submit" className="rounded-md border border-stone-300 px-2 py-1 hover:bg-stone-100">
                Salir
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}
