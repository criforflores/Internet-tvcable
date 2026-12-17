"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { RUTA_INICIO } from "@/lib/permisos";
import { borrarSesion, crearSesion } from "@/lib/session";

const LoginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email({ error: "Ingresa un correo válido" })),
  password: z.string().min(1, { error: "Ingresa tu contraseña" }),
});

export type EstadoLogin = { error?: string; email?: string } | undefined;

export async function iniciarSesion(_prev: EstadoLogin, formData: FormData): Promise<EstadoLogin> {
  const datos = LoginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  const email = String(formData.get("email") ?? "");
  if (!datos.success) {
    return { error: datos.error.issues[0]?.message ?? "Datos inválidos", email };
  }

  const usuario = await db.usuario.findUnique({ where: { email: datos.data.email } });
  const valido = usuario?.activo && (await bcrypt.compare(datos.data.password, usuario.passwordHash));
  if (!usuario || !valido) {
    return { error: "Correo o contraseña incorrectos", email };
  }

  await crearSesion({ userId: usuario.id, rol: usuario.rol, nombre: usuario.nombre });
  redirect(RUTA_INICIO);
}

export async function cerrarSesion() {
  await borrarSesion();
  redirect("/login");
}
