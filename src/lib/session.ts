import "server-only";
import { cookies } from "next/headers";
import { COOKIE_SESION, DURACION_SESION_MS, firmarSesion, type Sesion } from "./session-token";

export async function crearSesion(sesion: Sesion) {
  const token = await firmarSesion(sesion);
  const store = await cookies();
  store.set(COOKIE_SESION, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(Date.now() + DURACION_SESION_MS),
  });
}

export async function borrarSesion() {
  const store = await cookies();
  store.delete(COOKIE_SESION);
}
